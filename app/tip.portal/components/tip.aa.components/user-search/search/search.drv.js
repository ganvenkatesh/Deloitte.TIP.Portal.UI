(function () {
    'use strict';

    angular.module('tip.portal.components.aa.search')
        .directive('tipAaUserSearch', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-search/search/search.html',
                scope: {
                    searchType: '=',
                    configuration: '=?'
                },
                controller: [
                    '$scope',
                    '$stateParams',
                    '$state',
                    '$q',
                    '$templateRequest',
                    'tipDialogFactory',
                    'tipNotification',
                    'commonConfig',
                    'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.aa.api.user-service',
                    'tip.portal.components.aa.handler.errorService',
                    'tipLoader',
                    'tipGridCollection',
                    'portalConfig',
                    'portalNavigation',
                    'tipSecurity',
                    'tip.portal.components.aa.event-emitter.eventEmitter',
                    function ($scope,
                              $stateParams,
                              $state,
                              $q,
                              $templateRequest,
                              tipDialogFactory,
                              tipNotification,
                              commonConfig,
                              apiService,
                              userService,
                              errorService,
                              tipLoader,
                              tipGridCollection,
                              portalConfig,
                              portalNavigation,
                              tipSecurity,
                              eventEmitter) {
                        $scope.presets = [];
                        var adminState = portalConfig.getCurrentModuleAdminState();
                        var grid = {};
                        $scope.searchTypes = ['deloitteUser', 'nonDeloitteUser'];

                        var hasManageProviderPermission = tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.READ_PROVIDER);

                        if (['deloitteUser', 'nonDeloitteUser'].indexOf($scope.searchType) === -1) {
                            throw new Error('Incorrect search type');
                        }

                        !$scope.configuration && ($scope.configuration = {});

                        // setup grids
                        var user, userId, userDataSource;

                        if ($scope.searchType === 'deloitteUser') {
                            $scope.gridDataOptions = {
                                toolbarButtons: {
                                    treeView: false,
                                    filterFavorites: false,
                                    lockAll: false,
                                    mostRecent: false,
                                    checkAll: false,
                                    columnManager: true,
                                    presetsManager: false,
                                    exportManager: true,
                                    refresh: true
                                },
                                export: {
                                    defaults: {
                                        excel: true,
                                        pdf: false
                                    }
                                },
                                groupable: true,
                                scrollable: true,
                                autoBind: false,
                                noRecords: {
                                    template: function () {
                                        return '<span class="note-text">No results matched <span>"' + ($scope.selectedSearchTypeMessage === 'email' ? 'Email' : 'Last Name') + ': <b>' + $scope.searchTextMessage + '</b>"</span> lookup criteria</span>';
                                    }
                                },
                                actions: [
                                    {
                                        title: 'Add to TiP',
                                        icon: '<i class="glyphish-plus action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $state.go(adminState + '.aa.deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString
                                            });
                                        },
                                        enabled: function (item) {
                                            return !item.isTipUser && item.statusCode === 0;
                                        }
                                    }, {
                                        title: 'Enable User',
                                        icon: '<i class="glyphish-user-enable action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            enableUser(dataItem, 'statusCode', 'statusCodeDescription');
                                        },
                                        enabled: function (item) {
                                            return item.isTipUser && item.statusCode === 2;
                                        }
                                    }, {
                                        title: 'Disable User',
                                        icon: '<i class="glyphish-user-disable action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            disableUser(dataItem, 'statusCode', 'statusCodeDescription');
                                        },
                                        enabled: function (item) {
                                            return item.isTipUser && item.statusCode === 1;
                                        }
                                    }, {
                                        title: 'Edit User',
                                        icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $state.go(adminState + '.aa.deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString,
                                                tab: 'profile'
                                            });
                                        },
                                        enabled: function (item) {
                                            return item.isTipUser && item.statusCode === 1;
                                        }
                                    }, {
                                        title: 'Manage Security',
                                        icon: '<i class="glyphish-keyhole action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $state.go(adminState + '.aa.deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString,
                                                tab: 'security'
                                            });
                                        },
                                        enabled: function (item) {
                                            return item.isTipUser && item.statusCode === 1;
                                        }
                                    }
                                ],
                                columns: [
                                    {
                                        tipAction: true,
                                        stickyPosition: 0
                                    }, {
                                        field: 'id',
                                        title: 'ID',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'firstName',
                                        title: 'First Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        width: 200
                                    }, {
                                        field: 'lastName',
                                        title: 'Last Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        width: 200,
                                        template: '<a ng-click="executors.lastName(dataItem)" ng-bind="dataItem.lastName" ng-class="\'tipui-anchor\'" style="cursor: pointer">#: lastName #</a>',
                                        executor: function (dataItem) {
                                            $state.go(adminState + '.aa.deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString
                                            });
                                        }
                                    }, {
                                        field: 'email',
                                        title: 'Email',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        template: '#: email || "N/A"#',
                                        width: 200
                                    }, {
                                        field: 'office',
                                        title: 'Office',
                                        sortable: false,
                                        filterable: false,
                                        width: 200
                                    }, {
                                        field: 'isTipUser',
                                        title: 'Tip User',
                                        filterable: false,
                                        sortable: false,
                                        template: '#if(isTipUser){# Yes #}else{# No #}#'
                                    }, {
                                        field: 'isTipAdmin',
                                        title: 'Tip Admin',
                                        hidden: true,
                                        filterable: false,
                                        sortable: false,
                                        nonHideable: true
                                    }, {
                                        field: 'statusCode',
                                        title: 'Status Code',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'statusCodeDescription',
                                        title: 'User State',
                                        filterable: false,
                                        sortable: false
                                    }, {
                                        field: 'userName',
                                        title: 'User Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        hidden: true
                                    }, {
                                        field: 'lastModifiedOn',
                                        title: 'Last Modified On',
                                        filterable: false,
                                        sortable: false,
                                        template: '<span ng-show="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">{{dataItem.lastModifiedOn | date: "MM/dd/yy hh:mm:ss a Z"}}</span>' +
                                        '<span ng-hide="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">N/A</span>'
                                    }, {
                                        field: 'lastModifiedBy',
                                        title: 'Last Modified By',
                                        hidden: true,
                                        nonHideable: true,
                                        template: '#: lastModifiedBy || "N/A"#'
                                    }, {
                                        field: 'lastModifiedByName',
                                        title: 'Last Modified By Name',
                                        filterable: false,
                                        sortable: false,
                                        template: '#: lastModifiedByName || "N/A"#'
                                    }, {
                                        field: 'employeeStatusCode',
                                        title: 'Employee Status Code',
                                        hidden: true,
                                        sortable: false,
                                        filterable: false,
                                        nonHideable: true
                                    }, {
                                        field: 'employeeStatusDescription',
                                        title: 'Employee Status',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true
                                    }, {
                                        field: 'workPhone',
                                        title: 'Work Phone',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        hidden: true,
                                        template: '#: workPhone || "N/A"#'
                                    }, {
                                        field: 'cellPhone',
                                        title: 'Cell Phone',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    startswith: 'Starts with'
                                                }
                                            }
                                        },
                                        hidden: true,
                                        template: '#: cellPhone || "N/A"#'
                                    }, {
                                        field: 'createdOn',
                                        title: 'Created On',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'createdBy',
                                        title: 'Created By',
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'createdByName',
                                        title: 'Created By Name',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'lastLoginOn',
                                        title: 'Last Login On',
                                        hidden: true,
                                        nonHideable: true
                                    }, {
                                        field: 'tipUserId',
                                        title: 'Tip User ID',
                                        sortable: false,
                                        filterable: false,
                                        hidden: true,
                                        nonHideable: true
                                    }
                                ]
                            };
                            $scope.gridDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                requestEnd: function (e) {
                                    grid = tipGridCollection.get($scope.deloitteUserWidgetId);
                                    tipLoader.stopComponentLoader(angular.element(grid.wrapper[0]).find('.k-grid-content > table'));
                                    if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                                        $scope.$apply();
                                    }
                                },
                                requestStart: function (e) {
                                    var filters = this.filter();
                                    var data = e.sender.transport.data;

                                    if (!filters || !filters.filters || !filters.filters.length) {
                                        e.preventDefault();
                                        e.sender.transport.data = [{}];
                                    } else if (data && data[0] && Object.keys(data[0]).length === 0 && data[0].constructor === Object) {
                                        delete e.sender.transport.data;
                                    }
                                },
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                transport: {
                                    read: {
                                        url: apiService.entity.deloitteUser
                                    },
                                    update: {
                                        url: function (options) {
                                            return apiService.entity.deloitteUser + '(' + options.id + ')';
                                        },
                                        type: 'PUT'
                                    },
                                    parameterMap: function (options, type) {
                                        if (type === 'update') {
                                            if (options.statusCode === 0) {
                                                options.statusCode = 2;
                                            }

                                            return JSON.stringify({
                                                id: options.id,
                                                isTipAdmin: options.isTipAdmin,
                                                isTipUser: options.isTipUser,
                                                statusCode: options.statusCode,
                                                statusCodeDescription: options.statusCodeDescription,
                                                employeeStatusCode: options.employeeStatusCode,
                                                employeeStatusDescription: options.employeeStatusDescription
                                            });
                                        } else {
                                            return commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                        }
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
                                        id: 'id',
                                        fields: {
                                            lastModifiedOn: {
                                                type: 'date'
                                            }
                                        }
                                    }
                                }
                            });

                            userDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                transport: {
                                    read: {
                                        url: function () {
                                            return apiService.entity.deloitteUser + '(' + userId + ')';
                                        }
                                    },
                                    update: {
                                        url: function () {
                                            return apiService.entity.deloitteUser + '(' + userId + ')';
                                        },
                                        type: 'PUT'
                                    },
                                    parameterMap: commonConfig.fixODataV4FilterParameterMap
                                },
                                change: function (data) {
                                    user = data.items[0];
                                },
                                schema: {
                                    model: {
                                        id: 'id'
                                    }
                                }
                            });
                        } else {
                            /**
                             * NDU user
                             */
                            var createUserAvailable = portalNavigation.getScreenOptionBySref(adminState + '.aa.non-deloitte-user-search', 'createUserBtnAvailable', true);
                            var dataItem;
                            $scope.gridDataOptions = {
                                toolbarButtons: {
                                    treeView: false,
                                    filterFavorites: false,
                                    lockAll: false,
                                    mostRecent: false,
                                    checkAll: false,
                                    columnManager: true,
                                    presetsManager: false,
                                    exportManager: true,
                                    refresh: true,
                                    customActions: createUserAvailable ? [{
                                        title: 'Add user',
                                        iconClass: 'glyphish-plus-circle',
                                        callback: function () {
                                            $state.go(adminState + '.aa.non-deloitte-user-create');
                                        }
                                    }] : undefined
                                },
                                export: {
                                    defaults: {
                                        excel: true,
                                        pdf: false
                                    }
                                },
                                noRecords: {
                                    template: function () {
                                        return '<span class="note-text">No results matched <span>"' + ($scope.selectedSearchTypeMessage === 'email' ? 'Email' : 'Last Name') + ': <b>' + $scope.searchTextMessage + '</b>"</span> lookup criteria</span>';
                                    }
                                },
                                groupable: true,
                                scrollable: true,
                                autoBind: false,
                                actions: [
                                    {
                                        title: 'Enable User',
                                        icon: '<i class="glyphish-user-enable action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            enableUser(dataItem, 'userStatus', 'userStatusDescription');
                                        },
                                        enabled: function (item) {
                                            return item.userStatus === 2;
                                        }
                                    }, {
                                        title: 'Disable User',
                                        icon: '<i class="glyphish-user-disable action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            disableUser(dataItem, 'userStatus', 'userStatusDescription');
                                        },
                                        enabled: function (item) {
                                            return item.userStatus === 1;
                                        }
                                    }, {
                                        title: 'Resend Email Invite',
                                        icon: '<i class="glyphish-envelope action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            tipDialogFactory.confirmation({
                                                title: 'Send Invite Email',
                                                messages: ['Are you sure you want to send an email invitation to ' + dataItem.firstName + ' ' + dataItem.lastName],
                                                actions: [{
                                                    label: 'Cancel',
                                                    class: 'btn btn-secondary',
                                                    action: function (dialogInstance) {
                                                        dialogInstance.dismiss('cancel');
                                                    }
                                                }, {
                                                    label: 'Ok',
                                                    class: 'btn btn-primary',
                                                    action: function (dialogInstance) {
                                                        dialogInstance.dismiss('cancel');

                                                        userService.resendExternalUserInvite(dataItem.id).then(function () {
                                                            tipNotification.showToasterMessage('Invitation email has been send to ' + dataItem.firstName + ' ' + dataItem.lastName + ' successfully', 'success');
                                                        }).catch(function (error) {
                                                            error = error.error ? error.error.message : 'Server error';
                                                            tipNotification.showToasterMessage(error, 'error');
                                                        });
                                                    }
                                                }]
                                            });
                                        }
                                        // enabled: function (item) {
                                        //     return item.provisioningStatus === 3;
                                        // }
                                    }, {
                                        title: 'Reset Password',
                                        icon: '<i class="glyphish-refresh-2 action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            tipDialogFactory.confirmation({
                                                title: 'Reset User Password',
                                                messages: ['Are you sure you want to reset password ' + dataItem.firstName + ' ' + $scope.lastName],
                                                actions: [{
                                                    label: 'Cancel',
                                                    class: 'btn btn-secondary',
                                                    action: function (dialogInstance) {
                                                        dialogInstance.dismiss('cancel');
                                                    }
                                                }, {
                                                    label: 'Ok',
                                                    class: 'btn btn-primary',
                                                    action: function (dialogInstance) {
                                                        dialogInstance.dismiss('cancel');

                                                        userService.sendPasswordReset(dataItem.id).then(function () {
                                                            tipNotification.showToasterMessage('User password has been reset successfully', 'success');
                                                        }).catch(function (error) {
                                                            error = error.error ? error.error.message : 'Server error';
                                                            tipNotification.showToasterMessage(error, 'error');
                                                        });
                                                    }
                                                }]
                                            });
                                        },
                                        enabled: function (item) {
                                            return item.userStatus === 0;
                                        }
                                    }, {
                                        title: 'Edit User',
                                        icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $state.go(adminState + '.aa.non-deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString,
                                                tab: 'profile'
                                            });
                                        }
                                    }, {
                                        title: 'Manage security',
                                        icon: '<i class="glyphish-keyhole action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $state.go(adminState + '.aa.non-deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString,
                                                tab: 'security'
                                            });
                                        }
                                    }, {
                                        title: 'Change Provider',
                                        icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                        callback: function (_dataItem) {
                                            dataItem = _dataItem;
                                            $scope.changeProviderWindow.center();
                                            $scope.changeProviderWindow.open();
                                        },
                                        enabled: function (item) {
                                            return hasManageProviderPermission;
                                        }
                                    }
                                ],
                                columns: [
                                    {
                                        tipAction: true,
                                        stickyPosition: 0
                                    }, {
                                        field: 'id',
                                        title: 'ID',
                                        hidden: true,
                                        sortable: false,
                                        filterable: false,
                                        nonHideable: true
                                    }, {
                                        field: 'userName',
                                        title: 'User Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    neq: 'Is not equal to',
                                                    startswith: 'Starts with'
                                                    //endswith: 'End with'
                                                    //lt lte gt gte startswith endswith contains
                                                }
                                            }
                                        },
                                        width: 200,
                                        template: '<a href="" ng-click="executors.userName(dataItem)" ng-bind="dataItem.userName" ng-class="\'tipui-anchor\'" style="cursor: pointer">#: userName #</a>',
                                        executor: function (dataItem) {
                                            $state.go(adminState + '.aa.non-deloitte-user-details', {
                                                guid: dataItem.id,
                                                type: $stateParams.type,
                                                queryString: $stateParams.queryString
                                            });
                                        }
                                    }, {
                                        title: 'Provider',
                                        field: 'provider',
                                        filterable: false,
                                        sortable: false,
                                        template: '{{dataItem.provider || "N/A"}}',
                                        width: 200
                                    }, {
                                        field: 'firstName',
                                        title: 'First Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    neq: 'Is not equal to',
                                                    startswith: 'Starts with'
                                                    //endswith: 'End with'
                                                    //lt lte gt gte startswith endswith contains
                                                }
                                            }
                                        },
                                        width: 200
                                    }, {
                                        field: 'lastName',
                                        title: 'Last Name',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    neq: 'Is not equal to',
                                                    startswith: 'Starts with'
                                                    //endswith: 'End with'
                                                    //lt lte gt gte startswith endswith contains
                                                }
                                            }
                                        },
                                        width: 200
                                    }, {
                                        field: 'client',
                                        title: 'Client',
                                        hidden: true,
                                        nonHideable: true,
                                        filterable: false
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
                                        sortable: true
                                    }, {
                                        field: 'email',
                                        title: 'Email',
                                        filterable: {
                                            operators: {
                                                string: {
                                                    eq: 'Is equal to',
                                                    neq: 'Is not equal to',
                                                    startswith: 'Starts with'
                                                    //endswith: 'End with'
                                                    //lt lte gt gte startswith endswith contains
                                                }
                                            }
                                        },
                                        width: 200
                                    }, {
                                        field: 'userStatus',
                                        title: 'Status Code',
                                        hidden: true,
                                        nonHideable: true,
                                        filterable: false
                                    }, {
                                        field: 'userStatusDescription',
                                        title: 'User Status',
                                        filterable: false,
                                        sortable: false
                                    }, 
                                    // {
                                    //     field: 'provisioningStatus',
                                    //     title: 'Provisioning Status Code',
                                    //     hidden: true,
                                    //     nonHideable: true,
                                    //     filterable: false
                                    // }, {
                                    //     field: 'provisioningStatusDescription',
                                    //     title: 'Provisioning Status',
                                    //     filterable: false,
                                    //     sortable: false
                                    // }, 
                                    {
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
                                        hidden: true,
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
                                        hidden: true,
                                        template: '#: cellPhone || "N/A"#'
                                    }, {
                                        field: 'createdOn',
                                        title: 'Created On',
                                        hidden: true,
                                        nonHideable: true,
                                        sortable: false,
                                        filterable: false
                                    }, {
                                        field: 'createdBy',
                                        title: 'Created By',
                                        hidden: true,
                                        nonHideable: true,
                                        sortable: false,
                                        filterable: false
                                    }, {
                                        field: 'createdByName',
                                        title: 'Created By Name',
                                        hidden: true,
                                        nonHideable: true,
                                        sortable: false,
                                        filterable: false
                                    }, {
                                        field: 'lastModifiedOn',
                                        title: 'Last Modified On',
                                        filterable: false,
                                        sortable: false,
                                        template: '<span ng-show="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">{{dataItem.lastModifiedOn | date: "MM/dd/yy hh:mm:ss a Z"}}</span>' +
                                        '<span ng-hide="dataItem.lastModifiedOn && (dataItem.lastModifiedOn | date: \'yyyy\') > 1970">N/A</span>'
                                    }, {
                                        field: 'lastModifiedBy',
                                        title: 'Last Modified By',
                                        hidden: true,
                                        nonHideable: true,
                                        sortable: false,
                                        filterable: false
                                    }, {
                                        field: 'lastModifiedByName',
                                        title: 'Last Modified By Name',
                                        filterable: false,
                                        sortable: false,
                                        template: '#: lastModifiedByName || "N/A"#'
                                    }, {
                                        field: 'invitationEmailSent',
                                        title: 'Invitation Email Sent',
                                        hidden: true,
                                        nonHideable: true,
                                        filterable: false
                                    }, {
                                        field: 'passwordLastTimeReset',
                                        title: 'Password Last Time Reset',
                                        hidden: true,
                                        nonHideable: true,
                                        sortable: false,
                                        filterable: false
                                    }
                                ]
                            };
                            $scope.gridDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                transport: {
                                    read: {
                                        url: apiService.entity.nonDeloitteUser
                                    },
                                    update: {
                                        url: function (options) {
                                            return apiService.entity.nonDeloitteUser + '(' + options.id + ')';
                                        },
                                        type: 'PUT'
                                    },
                                    parameterMap: commonConfig.fixODataV4FilterParameterMap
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

                            userDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                transport: {
                                    read: {
                                        url: function () {
                                            return apiService.entity.nonDeloitteUser + '(' + userId + ')';
                                        }
                                    },
                                    update: {
                                        url: function () {
                                            return apiService.entity.nonDeloitteUser + '(' + userId + ')';
                                        },
                                        type: 'PUT'
                                    },
                                    parameterMap: commonConfig.fixODataV4FilterParameterMap
                                },
                                change: function (data) {
                                    user = data.items[0];
                                },
                                schema: {
                                    model: {
                                        id: 'id'
                                    }
                                }
                            });
                        }

                        function enableUser(dataItem, statusFieldName, descFieldName) {
                            userId = dataItem.id;

                            _enableUser(dataItem, statusFieldName, descFieldName);

                            $q.all([userDataSource.read()]).then(function () {
                                user[statusFieldName] = 1;
                                user[descFieldName] = 'Enabled';

                                userDataSource.data()[0].dirty = true;
                                return userDataSource.sync().fail(function () {
                                    _disableUser(dataItem, statusFieldName, descFieldName);
                                });
                            }).catch(function () {
                                _disableUser(dataItem, statusFieldName, descFieldName);
                            });
                        }

                        function disableUser(dataItem, statusFieldName, descFieldName) {
                            userId = dataItem.id;

                            _disableUser(dataItem, statusFieldName, descFieldName);

                            $q.all([userDataSource.read()]).then(function () {
                                user[statusFieldName] = 2;
                                user[descFieldName] = 'Disabled';

                                userDataSource.data()[0].dirty = true;
                                return userDataSource.sync().fail(function () {
                                    _enableUser(dataItem, statusFieldName, descFieldName);
                                });
                            }).catch(function () {
                                _enableUser(dataItem, statusFieldName, descFieldName);
                            });
                        }

                        function _enableUser(dataItem, statusFieldName, descFieldName) {
                            dataItem.set(statusFieldName, 1);
                            dataItem.set(descFieldName, 'Enabled');
                        }

                        function _disableUser(dataItem, statusFieldName, descFieldName) {
                            dataItem.set(statusFieldName, 2);
                            dataItem.set(descFieldName, 'Disabled');
                        }

                        // setup search
                        var deloitteUserDataSource, deloitteUserOptions, nonDeloitteUserDataSource,
                            nonDeloitteUserOptions, deletionFlagFilter, isDeletedFilter, moduleOptions;

                        if ($scope.searchType === 'deloitteUser') {
                            deloitteUserDataSource = $scope.gridDataSource;

                            $scope.deloitteUserWidgetId = 'admin-search-deloitte-user-grid';
                            deloitteUserOptions = $scope.gridDataOptions;
                        } else {
                            nonDeloitteUserDataSource = $scope.gridDataSource;

                            $scope.nonDeloitteUserWidgetId = 'admin-search-non-deloitte-user-grid';
                            nonDeloitteUserOptions = $scope.gridDataOptions;
                        }

                        deletionFlagFilter = {
                            field: 'Deletion_Flag',
                            operator: 'ne',
                            value: true
                        };

                        isDeletedFilter = {
                            field: 'IsDeleted',
                            operator: 'ne',
                            value: true
                        };

                        var getQueryStringObject = function (qstr) {
                            var query = {};
                            var a = (qstr[0] === '?' ? qstr.substr(1) : qstr).split('&');
                            for (var i = 0; i < a.length; i++) {
                                var b = a[i].split('=');
                                query[decodeURIComponent(b[0])] = decodeURIComponent(b[1] || '');
                            }
                            return query;
                        };
                        $scope.moduleOptions = {
                            formConfiguration: {
                                searchParams: angular.isDefined($stateParams.queryString) ? getQueryStringObject($stateParams.queryString) : {},
                                searchOptions: {
                                    deloitteUser: [{
                                        label: 'Email',
                                        value: 'email',
                                        minLength: 2,
                                        maxLength: 35
                                    }, {
                                        label: 'Last Name',
                                        value: 'lastName',
                                        minLength: 2,
                                        maxLength: 35
                                    }],
                                    nonDeloitteUser: [{
                                        label: 'Email',
                                        value: 'email',
                                        minLength: 2,
                                        maxLength: 35
                                    }, {
                                        label: 'Last Name',
                                        value: 'lastName',
                                        minLength: 2,
                                        maxLength: 35
                                    },
                                        {
                                            label: 'Client Name',
                                            value: 'clientName',
                                            minLength: 2,
                                            maxLength: 35
                                        }]
                                },
                                deloitteUserWidgetId: $scope.deloitteUserWidgetId,
                                nonDeloitteUserWidgetId: $scope.nonDeloitteUserWidgetId
                            },
                            grids: {
                                deloitteUser: {
                                    dataSource: deloitteUserDataSource,
                                    options: deloitteUserOptions,
                                    filters: {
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
                                        }
                                    }
                                },
                                nonDeloitteUser: {
                                    dataSource: nonDeloitteUserDataSource,
                                    options: nonDeloitteUserOptions,
                                    filters: {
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
                                        }
                                    }
                                }
                            }
                        };


                        var changeProviderTemplate = '';
                        $templateRequest('tip.portal/components/tip.aa.components/common/popup/change-provider-popup/change-provider-popup.html').then(function (template) {
                            changeProviderTemplate = template;
                            $scope.changeProviderWindow.refresh();
                        });
                        $scope.changeProviderOptions = {
                            width: '50%',
                            minWidth: '900px',
                            maxWidth: '1100px',
                            visible: false,
                            content: {
                                template: function () {
                                return changeProviderTemplate;
                                }
                            },
                            open: function () {
                                eventEmitter.emit('change-provider-popup:open', dataItem);
                            },
                            title: false,
                            draggable: false,
                            modal: true
                        };
                        $scope.parentUpdate = function() {
                            $scope.gridDataSource.read();
                        };

                        $scope.$on('tipui.search.performed', function (event, options) {
                            $stateParams.queryString = $.param({
                                entityType: options.selectedEntityType,
                                searchType: options.selectedSearchType,
                                text: options.searchText
                            });
                            $scope.searchTextMessage = options.searchText;
                            $scope.selectedSearchTypeMessage = options.selectedSearchType;

                            $scope.selectedEntityType = options.selectedEntityType;
                            $scope.searchPerformed = true;
                        });

                        if ($scope.configuration.searchFormOptions) {
                            var searchOptions = $scope.moduleOptions.formConfiguration.searchOptions,
                                searchOptionsSorted;

                            for (var propName in searchOptions) {
                                if ($scope.configuration.searchFormOptions[propName]) {
                                    if ($scope.configuration.searchFormOptions[propName].order) {
                                        searchOptionsSorted = [];
                                        $scope.configuration.searchFormOptions[propName].order.forEach(function (item) {
                                            searchOptionsSorted.push(searchOptions[propName].filter(function (searchOption) {
                                                return searchOption.value === item;
                                            })[0]);
                                        });

                                        searchOptions[propName] = searchOptionsSorted;
                                    }

                                    searchOptions[propName] = searchOptions[propName].filter(function (item) {
                                        if ($scope.configuration.searchFormOptions[propName][item.value]) {
                                            if ($scope.configuration.searchFormOptions[propName][item.value].disabled) {
                                                return false;
                                            }

                                            angular.merge(item, $scope.configuration.searchFormOptions[propName][item.value]);

                                            return true;
                                        } else {
                                            return true;
                                        }
                                    });
                                }
                            }
                        }

                        if ($scope.configuration.columnsOptions) {
                            if ($scope.searchType === 'deloitteUser') {
                                $scope.configuration.columnsOptions.deloitteUser && ($scope.gridDataOptions.columns = $scope.configuration.columnsOptions.deloitteUser);
                            } else {
                                $scope.configuration.columnsOptions.nonDeloitteUser && ($scope.gridDataOptions.columns = $scope.configuration.columnsOptions.nonDeloitteUser);
                            }
                        }

                        if ($scope.configuration.gridOptions) {
                            var paging;

                            if ($scope.searchType === 'deloitteUser') {
                                $scope.configuration.gridOptions.deloitteActions && $scope.configuration.gridOptions.deloitteActions.disabled &&
                                $scope.gridDataOptions.columns.splice(0, 1);

                                if ($scope.configuration.gridOptions.lastNameLink && $scope.configuration.gridOptions.lastNameLink.disabled) {
                                    $scope.gridDataOptions.columns.filter(function (column) {
                                        return column.field === 'lastName';
                                    })[0].template = '#: lastName #';
                                }

                                if ($scope.configuration.gridOptions.addToTipAction && $scope.configuration.gridOptions.addToTipAction.disabled) {
                                    $scope.gridDataOptions.actions = $scope.gridDataOptions.actions.filter(function (action) {
                                        return action.title !== 'Add to TiP';
                                    });
                                }
                            } else {
                                $scope.configuration.gridOptions.nonDeloitteActions && $scope.configuration.gridOptions.nonDeloitteActions.disabled &&
                                $scope.gridDataOptions.columns.splice(0, 1);

                                if ($scope.configuration.gridOptions.userNameLink && $scope.configuration.gridOptions.userNameLink.disabled) {
                                    $scope.gridDataOptions.columns.filter(function (column) {
                                        return column.field === 'userName';
                                    })[0].template = '#: userName #';
                                }

                                if ($scope.configuration.gridOptions.enableDisableAction && $scope.configuration.gridOptions.enableDisableAction.disabled) {
                                    $scope.gridDataOptions.actions = $scope.gridDataOptions.actions.filter(function (action) {
                                        return action.title !== 'Enable User' && action.title !== 'Disable User';
                                    });
                                }
                                if ($scope.configuration.gridOptions.resendEmailInvitationAction && $scope.configuration.gridOptions.resendEmailInvitationAction.disabled) {
                                    $scope.gridDataOptions.actions = $scope.gridDataOptions.actions.filter(function (action) {
                                        return action.title !== 'Resend email invite';
                                    });
                                }
                            }

                            if ($scope.configuration.gridOptions.paging) {
                                if ($scope.searchType === 'deloitteUser') {
                                    if ($scope.configuration.gridOptions.paging.deloitteUser) {
                                        paging = $scope.configuration.gridOptions.paging.deloitteUser;
                                    }
                                } else {
                                    if ($scope.configuration.gridOptions.paging.nonDeloitteUser) {
                                        paging = $scope.configuration.gridOptions.paging.nonDeloitteUser;
                                    }
                                }

                                paging.pageSize && ($scope.gridDataSource.options.pageSize = paging.pageSize) && ($scope.gridDataSource._pageSize = paging.pageSize);

                                if (paging.pageSizes) {
                                    !$scope.gridDataOptions.pageable && ($scope.gridDataOptions.pageable = {});
                                    $scope.gridDataOptions.pageable.pageSizes = paging.pageSizes;
                                }
                            }
                        }
                    }]
            };
        });
})();
