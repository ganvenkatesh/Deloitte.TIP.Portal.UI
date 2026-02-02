(function () {
  'use strict';

  angular.module('tip.portal.components.aa.provisioning').directive('tipAaProvisioning', [function () {
    return {
      restrict: 'E',
      templateUrl: 'tip.portal/components/tip.aa.components/provisioning/provisioning/provisioning.html',
      scope: {},
      controller: ['$scope', '$state', '$stateParams',
        'tip.portal.components.aa.end-point.end-point-service', 'tip.portal.components.aa.event-emitter.eventEmitter',
        'tip.portal.components.aa.handler.errorService', 'commonConfig', 'tip.portal.components.aa.api.user-service',  'portalConfig', 'CONFIG', '$templateCache',
        function ($scope, $state, $stateParams,
          apiService, eventEmitter,
          errorService, commonConfig, userService,  portalConfig, CONFIG, $templateCache) {
          $scope.tipuiConfig = CONFIG.TIPUI_CONFIG;
          $scope.presets = [];

          var adminState = portalConfig.getCurrentModuleAdminState();

          $scope.nonDeloitteUserDataSource = new kendo.data.DataSource({
            requestEnd: function(e) {
              $scope.showLoader = false;
              $scope.showNonDeloitteGrid = !(!e.response || !e.response.value || !e.response.value.length);

              if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                $scope.$apply();
              }
            },
            requestStart: function() {
              $scope.showLoader = true;
            },
            error: function(e) {
              errorService.handle(e);
            },
            type: 'odata-v4',
            transport: {
              read: {
                url: apiService.entity.nonDeloitteUser
              },
              update: {
                url: function(options){
                  return apiService.entity.nonDeloitteUser + '(' + options.id + ')';
                },
                type: 'PUT'
              },
              parameterMap: function (data, type) {
                // add support ANY
                var any, customFilter;
                if(data.filter && data.filter.filters){
                  any = data.filter.filters.filter(function(item) {
                    return item.operator === 'custom_any';
                  })[0];
                  data.filter.filters = data.filter.filters.filter(function(item) {
                    return item.operator !== 'custom_any';
                  });
                }

                // This is needed for Kendo grid's filters when using OData v4.
                // Call the default OData V4 parameterMap.
                var result = kendo.data.transports['odata-v4'].parameterMap(data, type);

                // inject ANY
                if(any) {
                  if(result.$filter){
                    result.$filter = (result.$filter[0] === '(' ? result.$filter.slice(0, -1): ('(' + result.$filter)) + ' ' +
                                            data.filter.logic + ' ' + any.field + 'any' + any.value + ')';
                  }else {
                    result.$filter = any.field + 'any' + any.value;
                  }
                }

                if (angular.isDefined(result) && result.$filter) {
                  // Remove the single quotation marks around the GUID (OData v4).
                  result.$filter = result.$filter.replace(/('[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}')/ig, function (x) {
                    return x.substring(1, x.length - 1);
                  });
                }

                // Fixed query TODO
                if (result.$filter && result.$orderby && result.$filter.indexOf('startswith') === 0 &&
                                        result.$filter.slice(11, result.$filter.indexOf(',')) === result.$orderby){

                  delete result.$orderby;
                }

                if (type === 'destroy') {
                  // send the destroyed data items as the "models" service parameter encoded in JSON
                  return data.Id;
                }
                return result;
              }
            },
            pageSize: 30,
            serverPaging: true,
            serverFiltering: true,
            serverSorting: true,
            sort: {
              field: 'lastName',
              dir: 'asc'
            },
            schema: {
              model: {
                id: 'id'
              }
            }
          });

          $scope.nonDeloitteUserDataOptions = {
            toolbarButtons: {
              treeView: false,
              filterFavorites: false,
              lockAll: false,
              mostRecent: false,
              checkAll: false,
              columnManager: true,
              presetsManager: false,
              exportManager: false,
              refresh: true
            },
            sortable: {
              mode: 'multiple',
              allowUnsort: true
            },
            noRecords: {
              template: '<span class="note-text">There is no data on current page</span>'
            },
            groupable: true,
            scrollable: true,
            autoBind: false,
            actions: [
              {
                title: 'Decline',
                icon: '<i class="glyphish-user-disable action-icon blue-grey icon-sm"></i>',
                callback: function (dataItem) {
                  $scope.currentItem = {
                    item: dataItem,
                    action: 'Decline'
                  };

                  // set title for window
                  $scope.kendoWindowTitle = 'Decline ' + dataItem.email;

                  // open window
                  $scope.confirmationWindow.center();
                  $scope.confirmationWindow.open();
                },
                enabled: function (item) {
                  // only Awaiting Approval status
                  return item.provisioningStatus === 1;
                }
              }, {
                title: 'Approve',
                icon: '<i class="glyphish-user-enable action-icon blue-grey icon-sm"></i>',
                callback: function (dataItem) {
                  $scope.currentItem = {
                    item: dataItem,
                    action: 'Approve'
                  };

                  // set title for window
                  $scope.kendoWindowTitle = 'Approve ' + dataItem.email;

                  // open window
                  $scope.confirmationWindow.center();
                  $scope.confirmationWindow.open();
                },
                enabled: function (item) {
                  // only Awaiting Approval status
                  return item.provisioningStatus === 1;
                }
              }, {
                title: 'Resend Invitation',
                icon: '<i class="glyphish-envelope action-icon blue-grey icon-sm"></i>',
                callback: function (dataItem) {
                  $scope.currentItem = {
                    item: dataItem,
                    action: 'Resend Invitation'
                  };

                  // set title for window
                  $scope.kendoWindowTitle = 'Resend Invitation ' + dataItem.email;

                  // open window
                  $scope.confirmationWindow.center();
                  $scope.confirmationWindow.open();
                },
                enabled: function (item) {
                  // only Invitation Send status
                  return item.provisioningStatus === 3;
                }
              }
            ],
            columns: [
              {
                tipAction: true
              }, {
                field: 'userName',
                title: 'User Name',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      neq: 'Is not equal to',
                      startswith: 'Starts with'
                    }
                  }
                },
                template: '#: userName #'
              }, {
                field: 'id',
                title: 'ID',
                hidden: true,
                nonHideable: true
              }, {
                field: 'firstName',
                title: 'First Name',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      neq: 'Is not equal to',
                      startswith: 'Starts with'
                    }
                  }
                }
              }, {
                field: 'lastName',
                title: 'Last Name',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      neq: 'Is not equal to',
                      startswith: 'Starts with'
                    }
                  }
                }
              }, {
                field: 'clientName',
                title: 'Client Name',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      startswith: 'Starts with'
                    }
                  }
                },
                sortable: true,
              }, {
                field: 'email',
                title: 'Email',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      neq: 'Is not equal to',
                      startswith: 'Starts with'
                    }
                  }
                }
              }, {
                field: 'provisioningStatusDescription',
                title: 'Provisioning Status',
                filterable: false,
                sortable: false
              }, {
                field: 'workPhone',
                title: 'Work Phone',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      startswith: 'Starts with'
                      //endswith: 'End with'
                    }
                  }
                },
                template: '#: workPhone || "N/A"#'
              }, {
                field: 'cellPhone',
                title: 'Cell Phone',
                filterable: {
                  operators: {
                    string: {
                      eq: 'Is equal to',
                      startswith: 'Starts with'
                      //endswith: 'End with'
                    }
                  }
                },
                template: '#: cellPhone || "N/A"#'
              }, {
                field: 'createdOn',
                title: 'Created On',
                filterable: false,
                sortable: false,
                template: '<span ng-show="dataItem.createdOn && (dataItem.createdOn | date: \'yyyy\') > 1970">{{dataItem.createdOn | date: "MM/dd/yy hh:mm:ss a Z"}}</span>' +
                                                '<span ng-hide="dataItem.createdOn && (dataItem.createdOn | date: \'yyyy\') > 1970">N/A</span>'
              }, {
                field: 'createdByName',
                title: 'Created By',
                filterable: false,
                sortable: false
              }, {
                field: 'lastModifiedOn',
                title: 'Last Modified On',
                filterable: false,
                sortable: false,
                template: '<span ng-show="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">{{dataItem.lastModifiedOn | date: "MM/dd/yy hh:mm:ss a Z"}}</span>' +
                                                '<span ng-hide="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">N/A</span>'
              }, {
                field: 'lastModifiedByName',
                title: 'Last Modified By',
                filterable: false,
                sortable: false,
                template: '#: lastModifiedByName || "N/A"#'
              }
            ]
          };

          $scope.searchConfiguration = {
            searchParams: angular.isDefined($stateParams.queryString) ? $.deparam($stateParams.queryString) : {},
            fieldConfig: {
              minLength: 2,
              maxLength: 35
            },
            searchOptions: [
              {
                label: 'Last Name',
                value: 'lastName'
              }, {
                label: 'Email',
                value: 'email'
              }, {
                label: 'Client Name',
                value: 'clientName'
              }, {
                label: 'Provisioning status',
                value: 'provisioningStatus'
              }
            ],
            searchOptionsProvisioningStatus: [
              {
                label: 'Awaiting Approval',
                value: 'awaitingApproval'
              }, {
                label: 'Rejected',
                value: 'rejected'
              }, {
                label: 'Invite Sent',
                value: 'inviteSent'
              }, {
                label: 'Active',
                value: 'active'
              }
            ]
          };
          var filters = {
            module: {
              filter: function (value) {
                return {
                  field: 'userModules/',
                  operator: 'custom_any',
                  value: '(c: c/moduleId eq ' + value + ')'
                };
              }
            },
            lastName: {
              filter: function (value) {
                return {
                  field: 'lastName',
                  operator: 'startswith',
                  value: value
                };
              }
            },
            email: {
              filter: function (value) {
                return {
                  field: 'email',
                  operator: 'startswith',
                  value: value
                };
              }
            },
            clientName: {
              filter: function (value) {
                return {
                  field: 'clientName',
                  operator: 'startswith',
                  value: value
                };
              }
            },
            provisioningStatus: {
              filter: function (value) {
                var status = {
                  awaitingApproval: 1,
                  rejected: 2,
                  inviteSent: 3,
                  active: 4,
                };

                return {
                  field: 'provisioningStatus',
                  operator: 'eq',
                  value: status[value]
                };
              }
            }
          };

          $scope.search = function(type, value, module){
            var filtersArr = [];

            if (value) { filtersArr.push(filters[type].filter(value)); }
            if (module) { filtersArr.push(filters.module.filter(module)); }

            // filter datasource
            $scope.nonDeloitteUserDataSource.filter(filtersArr);
            // change url
            $state.transitionTo(adminState + '.aa.provisioning', { module: module, type: type, queryString: value }, { location: true, inherit: true, relative: $state.$current, notify: false });
          };

          // ### Confirmation window for deleting group
          function getTemplate(url) {
            var tpl = $templateCache.get(url);

            if(tpl){
              return { template: tpl.replace(/\\/g, '\\\\') };
            }else {
              return { url: url };
            }
          }
          // options
          $scope.kendoConfirmationWindowOptions = {
            width: '50%',
            minWidth: '400px',
            maxWidth: '700px',
            visible: false,
            title: false,
            content: getTemplate('tip.portal/components/tip.aa.components/provisioning/provisioning/modals/confirmation/confirmation.html'),
            draggable: false,
            modal: true
          };

          $scope.continueAction = function(){
            if($scope.currentItem.action === 'Resend Invitation'){
              userService.resendExternalUserInvite($scope.currentItem.item.id).catch(function(e){
                errorService.handle(e);
              });
            }else if($scope.currentItem.action === 'Decline'){
              userService.approveRejectExternalUsers($scope.currentItem.item.id, false).catch(function(e){
                errorService.handle(e);
              });
            }else if($scope.currentItem.action === 'Approve'){
              userService.approveRejectExternalUsers($scope.currentItem.item.id, true).catch(function(e){
                errorService.handle(e);
              });
            }

            $scope.confirmationWindow.close();
          };
        }
      ] };
  }]
  );
})();
