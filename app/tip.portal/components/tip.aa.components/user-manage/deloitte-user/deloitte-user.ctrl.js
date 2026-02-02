(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage').controller('tip.portal.components.aa.user-manage.deloitte-user-ctrl', DeloitteUserCtrl);

    DeloitteUserCtrl.$inject = [
        'tip.portal.components.aa.user-manage.base-user-init-factory',
        '$scope',
        '$state',
        '$q',
        'commonConfig',
        'portalConfig',
        'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.handler.errorService',
        'tip.portal.components.aa.api.user-service',
        'tipNotification',
        'tip.portal.components.aa.user-manage.rm-roles-du',
        'tip.portal.components.aa.service.dirty-checking',
        'restriction-manager-cache',
        'tipLoader'
    ];

    function DeloitteUserCtrl(baseUserInitFactory,
                              $scope,
                              $state,
                              $q,
                              commonConfig,
                              portalConfig,
                              apiService,
                              errorService,
                              userService,
                              tipNotification,
                              RMRoles,
                              dirtyChecking,
                              AuthZCache,
                              tipLoader) {

        baseUserInitFactory.call(this, $scope, RMRoles);

        $scope.$on('$destroy', function () {
            AuthZCache.removeAll();
        });

        var adminState = portalConfig.getCurrentModuleAdminState();
        var self = this;
        var stateParams = $state.params;

        var moduleDefer = $q.defer();
        var userDefer = $q.defer();
        var initModulesDefer = $q.defer();

        $scope.isUserLoaded = false;
        $scope.groupsPresets = [];
        $scope.rolesPresets = [];

        $scope.tipAdminAccess;

        self.latestState = {};
        // waiting for permissins, modules and user data
        $q.all([moduleDefer.promise, userDefer.promise]).then(function () {

            //initialize Auth statements
            self.setUserId($scope.userDetails.tipUserId || $scope.userDetails.id);
            self.initRolesDataSource(true);
            self.initGroupsDataSource(true);
            self.setManageRestrictionMessage('Assign User: ' + $scope.userDetails.firstName + ' ' + $scope.userDetails.lastName);
            self.getModulesForRoles();

            $scope.isUserLoaded = true;
            initModulesDefer.resolve();
        }).catch(function (e) {
            // show error
            tipLoader.stop();
            errorService.handle(e);
        }).finally(function () {
            $scope.disabledActions = false;
        });

        $scope.deloitteUserGuid = stateParams.guid;

        $scope.disabledActions = false;
        $scope.modulesMultiSelectChange = function () {
            self.getModulesForRoles();
            $scope.updateItem();
        };

        $scope.updateItem = function () {
            $scope.disabledActions = true;
            $scope.deloitteUserDataSource.data()[0].dirty = true;
            tipLoader.start();
            $q.all([
                $scope.deloitteUserDataSource.sync()
            ]).then(function () {
                tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
            }).finally(function () {
                tipLoader.stop();
                $scope.disabledActions = false;
            });
        };

        if (!$scope.deloitteUserGuid) {
            errorService.handle('Mandatory parameter "deloitte-user-guid" wasn\'t setup');
            return false;
        }

        // datasource for current user
        $scope.deloitteUserDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            requestStart: function (e) {
                tipLoader.start();
            },
            requestEnd: function (e) {
                tipLoader.stop();
            },
            error: function (e) {
                tipLoader.stop();
                if (e.status === 'error' && e.xhr && e.xhr.status === 404) {
                    $state.go(adminState + '.aa.deloitte-user-search');
                } else {
                    errorService.handle(e);
                }
            },
            transport: {
                read: {
                    url: apiService.entity.deloitteUser + '(' + $scope.deloitteUserGuid + ')?$expand=modules'
                },
                update: {
                    url: apiService.entity.deloitteUser + '(' + $scope.deloitteUserGuid + ')',
                    dataType: 'json',
                    type: 'PUT',
                    contentType: 'application/json;IEEE754Compatible=true'
                },
                parameterMap: function (options, type) {
                    if (type === 'read') {
                        var context = $scope.deloitteUserDataSource.transport;
                        return commonConfig.fixODataV4FilterParameterMap.apply(context, arguments);
                    } else if (type === 'update') {
                        var authStatements = [];

                        return JSON.stringify({
                            id: options.id,
                            isTipAdmin: !!$scope.userDetails.isTipAdmin,
                            isTipUser: !!$scope.userDetails.isTipUser,
                            statusCode: $scope.userDetails.isTipUser ? ($scope.userDetails.statusCode === 0 ? 2 : $scope.userDetails.statusCode) : $scope.userDetails.statusCode,
                            statusCodeDescription: $scope.userDetails.statusCode === 1 ? 'Enabled' : 'Disabled',
                            employeeStatusCode: $scope.userDetails.employeeStatusCode,
                            employeeStatusDescription: $scope.userDetails.employeeStatusDescription,
                            modules: $scope.selectedModules.list.map(function (item) {
                                return {id: item.id};
                            })
                        });
                    }
                }
            },
            change: function (data) {
                if (data.items.length === 0) {
                    errorService.handle('Current "Deloitte User GUID" didn\'t match any User');
                } else if (data.action !== 'sync' && data.field !== 'authStatements') {
                    $scope.userDetails = angular.copy(data.items[0]);

                    self.latestState = {
                        cellPhone: $scope.userDetails.cellPhone,
                        countryCode: $scope.userDetails.countryCode,
                        department: $scope.userDetails.department,
                        userName: $scope.userDetails.userName,
                        firstName: $scope.userDetails.firstName,
                        lastName: $scope.userDetails.lastName,
                        email: $scope.userDetails.email,
                        isTipUser: $scope.userDetails.isTipUser,
                        isTipAdmin: $scope.userDetails.isTipAdmin,
                        office: $scope.userDetails.office,
                        statusCode: $scope.userDetails.statusCode,
                        title: $scope.userDetails.title,
                        createdOn: $scope.userDetails.createdOn,
                        createdByName: $scope.userDetails.createdByName,
                        lastModifiedOn: $scope.userDetails.lastModifiedOn,
                        lastModifiedByName: $scope.userDetails.lastModifiedByName,
                        workPhone: $scope.userDetails.workPhone
                    };
                    self.latestState.modules = [];

                    var moduleIds = [];
                    $scope.selectedModules.list = [];
                    $scope.userDetails.modules.forEach(function (item) {
                        moduleIds.push(item.id);
                        $scope.selectedModules.list.push(item);
                        self.latestState.modules.push(item.id);
                    });

                } else if (data.action === 'sync') {
                    self.latestState = {
                        cellPhone: $scope.userDetails.cellPhone,
                        countryCode: $scope.userDetails.countryCode,
                        department: $scope.userDetails.department,
                        userName: $scope.userDetails.userName,
                        firstName: $scope.userDetails.firstName,
                        lastName: $scope.userDetails.lastName,
                        email: $scope.userDetails.email,
                        isTipUser: $scope.userDetails.isTipUser,
                        isTipAdmin: $scope.userDetails.isTipAdmin,
                        office: $scope.userDetails.office,
                        statusCode: $scope.userDetails.statusCode,
                        title: $scope.userDetails.title,
                        createdOn: $scope.userDetails.createdOn,
                        createdByName: $scope.userDetails.createdByName,
                        lastModifiedOn: $scope.userDetails.lastModifiedOn,
                        lastModifiedByName: $scope.userDetails.lastModifiedByName,
                        workPhone: $scope.userDetails.workPhone
                    };

                    self.latestState.modules = [];

                    $scope.selectedModules.list.forEach(function (item) {
                        self.latestState.modules.push(item.id);
                    });
                }

                safeApply();
            },
            schema: {
                model: {
                    id: 'id'
                }
            }
        });

        // get data for current user
        $scope.deloitteUserDataSource.read().always(function () {
            userDefer.resolve();
        });

        // change user tip status handler
        $scope.isTipUserChange = function (value) {
            if (!$scope.userDetails.isTipUser && value === true) {
                $scope.setUserEnabled(1);
            }
            $scope.userDetails.isTipUser = value;
        };

        // change user admin status handler
        $scope.isTipAdminChange = function (value) {
            $scope.changeInTipAdmin = $scope.userDetails.isTipAdmin;

            userService.setAsTipAdmin($scope.userDetails.id,value).then(function () {
              $scope.changeInTipAdmin = value;
              tipNotification.showToasterMessage('TipAdmin access changed successfully', 'success');
            }).catch(function(error) {
              error = 'You are not authorized to change TipAdmin access';
              tipNotification.showToasterMessage(error, 'error');
            })
            .finally(function() {
              $scope.userDetails.isTipAdmin = $scope.changeInTipAdmin;
              $scope.deloitteUserDataSource.read();
            })
      
        };

        // change user enebled status handler
        $scope.setUserEnabled = function (value) {
            $scope.userDetails.statusCode = value;
        };

        $scope.hasChanges = function () {
            return self.hasChanges($scope.userDetails);
        };

        // cancel all custom changes
        $scope.cancelCustomChanges = function () {
            $scope.userDetails = angular.copy(self.latestState);
        };

        // cancel all custom changes
        $scope.cancelChanges = function () {
            $state.go(adminState + '.aa.deloitte-user-search', {
                type: stateParams.type,
                queryString: stateParams.queryString
            });
        };

        $scope.modulesOptions = {
            placeholder: 'Select Modules ...',
            dataTextField: 'name',
            dataValueField: 'id',
            dataSource: {
                type: 'odata-v4',
                transport: {
                    read: {
                        url: apiService.modules.get
                    }
                },
                sort: {field: 'name', dir: 'asc'}
            },
            dataBound: function (event) {
                var modulesMultiselect = event.sender;
                $scope.modules = modulesMultiselect.dataSource.data().map(function (item) {
                    return {id: item.id, name: item.name};
                });
                moduleDefer.resolve();
            }
        };

        dirtyChecking.bind($scope, $scope.hasChanges);

        function safeApply() {
            if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                $scope.$apply();
            }
        }
    }
})();
