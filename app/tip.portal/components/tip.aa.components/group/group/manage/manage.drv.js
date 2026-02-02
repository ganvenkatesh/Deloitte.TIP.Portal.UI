(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group')
        .directive('tipAaGroupManage', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/group/group/manage/manage.html',
                scope: {},
                controller: [
                    '$scope',
                    '$q',
                    '$state',
                    '$stateParams',
                    '$templateRequest',
                    'commonConfig',
                    'tipNotification',
                    'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.aa.handler.errorService',
                    'tip.portal.components.aa.event-emitter.eventEmitter',
                    'tipDialogFactory',
                    'portalConfig',
                    'tip.portal.components.aa.group.rm-roles',
                    'tip.aa.oidc.authService',
                    'portalConfigManager',
                    'tip.portal.components.aa.service.dirty-checking',
                    'tipLoader',
                    function ($scope,
                              $q,
                              $state,
                              $stateParams,
                              $templateRequest,
                              commonConfig,
                              tipNotification,
                              apiService,
                              errorService,
                              eventEmitter,
                              tipDialogFactory,
                              portalConfig,
                              RMRoles,
                              authService,
                              portalConfigManager,
                              dirtyChecking,
                              tipLoader) {

                        var groupTypes = {
                            clientGlobal: 1,
                            moduleGlobal: 2,
                            moduleAndClientGlobal: 3
                        };

                        // SETTINGS FOR MANAGE ROLES COMPONENT
                        $scope.RMRoles = RMRoles;

                        $scope.getManageRestrictionMessage = function () {
                            if ($scope.groupType === groupTypes.clientGlobal || $scope.groupType === groupTypes.moduleAndClientGlobal) {
                                return 'You cannot assign role %role% to the group ' + $scope.selectedGroup.name + ' because the role cannot be assigned to client groups.';
                            } else {
                                return 'You cannot assign role %role% to the group ' + $scope.selectedGroup.name + ' because the group or its children has Non-Deloitte Users';
                            }
                        };

                        $scope.hasNonDeloitteUsers = function () {
                            if ($scope.groupType === groupTypes.clientGlobal || $scope.groupType === groupTypes.moduleAndClientGlobal) {
                                return true;
                            } else {
                                var NON_DELOITTE_USER = 2;
                                return !!_.find($scope.users.list, function (item) {
                                    return item.accountType === NON_DELOITTE_USER;
                                });
                            }
                        };

                        var adminState = portalConfig.getCurrentModuleAdminState();
                        if (!$stateParams.moduleId) {
                            $state.go(adminState + '.aa.group-search');
                        }

                        $scope.currentSession = {
                            isTipAdmin: portalConfigManager.fullAccess,
                            isInternalUser: authService.isInternal,
                            isExternalUser: !authService.isInternal
                        };

                        $scope.isNDUandNotTA = $scope.currentSession.isExternalUser && !$scope.currentSession.isTipAdmin;

                        $scope.treeviewOptions = {};
                        $scope.activeTabIndex = 0;
                        $scope.manageGroupValidation = {};
                        $scope.assignRolesModules = [];
                        $scope.selectedGroup = {};
                        $scope.selectedModule = {
                            id: $stateParams.moduleId
                        };

                        var moduleDefer = $q.defer(),
                            groupDefer = $q.defer(),
                            latestState = {};

                        $scope.group = {
                            client: {}
                        };

                        var selectedModulesPrevState = [];
                        $scope.$watch('selectedModules.list', function (newVal, prevVal) {
                            selectedModulesPrevState = prevVal.map(function (item) {
                                return item.id;
                            });
                        });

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
                            dataBound: function () {
                                $scope.modules = this.dataSource.data();
                                moduleDefer.resolve();
                            },
                            change: function (e) {
                                removeModuleHandler(selectedModulesPrevState, this.value()).then(function (moduleId) {
                                    var changeDefer = $q.defer();
                                    changeDefer.resolve();

                                    return changeDefer.promise.then(function () {
                                        if ($scope.groupType === 1 && moduleId) {
                                            $scope.assignRolesModules.some(function (moduleData) {
                                                if (moduleId === moduleData.module.id && moduleData.inheritedRoles.length) {
                                                    moduleData.roles = [];
                                                    $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                                        return selectedModulesPrevState.indexOf(item.id) > -1;
                                                    });
                                                }
                                            });
                                        }

                                        initInheritedRoles();
                                    });
                                }).catch(function () {
                                    $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                        return selectedModulesPrevState.indexOf(item.id) > -1;
                                    });
                                });
                            }
                        };

                        function removeModuleHandler(prevState, newState) {
                            var removeDefer = $q.defer();
                            var itemId;

                            //if we are going to remove module
                            if (newState.length < prevState.length) {
                                itemId = prevState.filter(function (item) {
                                    return newState.indexOf(item) === -1;
                                })[0];

                                var showPopup = $scope.assignRolesModules.some(function (moduleData) {
                                    return moduleData.module.id === itemId && moduleData.roles.length;
                                });

                                var showPopupForInheritedRoles = $scope.assignRolesModules.some(function (moduleData) {
                                    return moduleData.module.id === itemId && moduleData.inheritedRoles.length;
                                });

                                if (showPopup) {
                                    var dialog = tipDialogFactory.confirmation({
                                        title: 'Confirmation',
                                        messages: ['Removing a module will remove all directly role assignments for this module.'],
                                        actions: [{
                                            label: 'Cancel',
                                            class: 'btn btn-secondary',
                                            action: function (dialogInstance) {
                                                dialogInstance.dismiss('cancel');
                                                removeDefer.reject();
                                            }
                                        }, {
                                            label: 'Confirm',
                                            class: 'btn btn-primary',
                                            action: function (dialogInstance) {
                                                dialogInstance.close('close');
                                                removeDefer.resolve(itemId);
                                            }
                                        }]
                                    });
                                    dialog.result.then(function () {
                                        removeDefer.reject();
                                    });
                                    dialog.closed.then(function () {
                                        removeDefer.reject();
                                    });
                                } else if (showPopupForInheritedRoles) {
                                    tipDialogFactory.confirmation({
                                        title: 'Confirmation',
                                        messages: ['There are roles inherited from the groups, please remove the groups if you want them deleted.'],
                                        actions: [{
                                            label: 'Close',
                                            class: 'btn btn-secondary',
                                            action: function (dialogInstance) {
                                                dialogInstance.dismiss('cancel');
                                            }
                                        }]
                                    });
                                    removeDefer.resolve(itemId);
                                } else {
                                    removeDefer.resolve(itemId);
                                }
                            } else {
                                removeDefer.resolve();
                            }

                            return removeDefer.promise;
                        }

                        $scope.groupDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.groups.get + '(' + $stateParams.groupId + ')?$expand=users($expand=modules),clients,authstatements($expand=tipRole,tipSecurableSet($expand=items)),parents'
                                },
                                update: {
                                    url: apiService.groups.get + '(' + $stateParams.groupId + ')'
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'read') {
                                        return commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                    } else if (type === 'update') {
                                        options.clients && (delete options.clients);

                                        options.parentIds = $scope.groups.map(function (item) {
                                            return item.id;
                                        });
                                        options.users = $scope.users.list.map(function (item) {
                                            return {id: item.id};
                                        });

                                        var authStatements = [];

                                        $scope.assignRolesModules.forEach(function (moduleData) {
                                            moduleData.roles && moduleData.roles.forEach(function (role) {
                                                authStatements.push(role.authStatement);
                                            });
                                        });

                                        options.authStatements = authStatements.map(function (authStatement) {
                                            var result;

                                            if (!authStatement.tipSecurableSet || !authStatement.tipSecurableSet.items) {
                                                authStatement.tipSecurableSet = {
                                                    items: []
                                                };
                                            }

                                            result = {
                                                tipUserId: null,
                                                tipGroupId: authStatement.tipGroupId,
                                                tipRoleId: authStatement.tipRoleId,
                                                tipModuleId: authStatement.tipModuleId,
                                                tipSecurableSet: {
                                                    items: authStatement.tipSecurableSet.items.map(function (item) {
                                                        return {
                                                            ids: item.ids,
                                                            typeId: item.typeId
                                                        };
                                                    })
                                                },
                                                tipRole: {
                                                    id: authStatement.tipRole.id,
                                                    name: authStatement.tipRole.name
                                                }
                                            };

                                            if (!result.tipSecurableSet.items.length) {
                                                result.tipSecurableSet = null;
                                            }

                                            return result;
                                        });

                                        return JSON.stringify(options);
                                    }
                                }
                            },
                            change: function (e) {
                                var item = e.items[0];

                                latestState.name = item.name;
                                latestState.moduleId = item.moduleId;
                                latestState.users = [];
                                latestState.parentIds = [];
                                latestState.authStatements = [];
                                ((item.users && item.users.length) ? item.users : $scope.users.list).forEach(function (item) {
                                    latestState.users.push(item.id);
                                });
                                if (item.parentIds) {
                                    item.parentIds.forEach(function (id) {
                                        latestState.parentIds.push(id);
                                    });
                                }

                                if (e.action === 'sync') {
                                    var authStatements = [];

                                    $scope.assignRolesModules.forEach(function (moduleData) {
                                        moduleData.roles && moduleData.roles.forEach(function (role) {
                                            authStatements.push(role.authStatement);
                                        });
                                    });

                                    latestState.authStatements = authStatements;
                                }

                                groupDefer.resolve();
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            }
                        });
                        var firstLoad = true;

                        $scope.loadData = function(){
                        tipLoader.start();  
                        $scope.groupDataSource.read().always(function () {
                            tipLoader.stop();
                            if (!firstLoad){
                            init();
                            } else {
                            firstLoad = false;
                            }                
                        });
                        }

                        $scope.loadData();

                        $q.all([moduleDefer.promise, groupDefer.promise]).then(function () {
                            init();
                        });

                        $scope.hasChanges = function () {
                            for (var prop in latestState) {
                                if (prop === 'users') {
                                    if (latestState.users.length !== $scope.users.list.length) {
                                        return true;
                                    }
                                    if (!$scope.users.list.every(function (item) {
                                            return latestState.users.indexOf(item.id) !== -1;
                                        })) {
                                        return true;
                                    }
                                } else if (prop === 'parentIds') {
                                    if (latestState.parentIds.length !== $scope.groups.length) {
                                        return true;
                                    }
                                    if (!$scope.groups.every(function (item) {
                                            return latestState.parentIds.indexOf(item.id) !== -1;
                                        })) {
                                        return true;
                                    }
                                } else if (prop === 'authStatements') {
                                    var authStatements = [];

                                    $scope.assignRolesModules.forEach(function (moduleData) {
                                        moduleData.roles && moduleData.roles.forEach(function (role) {
                                            authStatements.push(role.authStatement);
                                        });
                                    });

                                    if (latestState.authStatements.length !== authStatements.length) {
                                        return true;
                                    }
                                    if (!authStatements.every(function (item) {
                                            var authStatement = latestState.authStatements.filter(function (authStatement) {
                                                return authStatement.tipRoleId === item.tipRoleId;
                                            })[0];

                                            if (!authStatement) {
                                                return false;
                                            }

                                            !authStatement.tipSecurableSet && (authStatement.tipSecurableSet = {});
                                            !authStatement.tipSecurableSet.items && (authStatement.tipSecurableSet.items = []);

                                            !item.tipSecurableSet && (item.tipSecurableSet = {});
                                            !item.tipSecurableSet.items && (item.tipSecurableSet.items = []);

                                            if (authStatement.tipSecurableSet.items.length !== item.tipSecurableSet.items.length) {
                                                return false;
                                            }

                                            if (authStatement.tipSecurableSet.items.some(function (securableSetItem) {
                                                    var _securableSetItem = item.tipSecurableSet.items.filter(function (item) {
                                                        return item.typeId === securableSetItem.typeId
                                                    })[0];

                                                    if (!_securableSetItem) {
                                                        return true;
                                                    }

                                                    if (securableSetItem.ids.length !== _securableSetItem.ids.length) {
                                                        return true;
                                                    }

                                                    if (securableSetItem.ids.some(function (item) {
                                                            return _securableSetItem.ids.indexOf(item) === -1;
                                                        })) {
                                                        return true;
                                                    }
                                                })) {
                                                return false;
                                            }

                                            return true;
                                        })) {
                                        return true;
                                    }
                                } else if (prop === 'name') {
                                    latestState[prop] === null && (latestState[prop] = '');
                                    latestState[prop] === undefined && (latestState[prop] = '');

                                    $scope.selectedGroup[prop] === null && ($scope.selectedGroup[prop] = '');
                                    $scope.selectedGroup[prop] === undefined && ($scope.selectedGroup[prop] = '');

                                    if (latestState[prop] !== $scope.selectedGroup[prop]) {
                                        latestState[prop];
                                        return true;
                                    }
                                }
                            }
                        };

                        $scope.isGlobalClient = function (item) {
                            return !!(item.clients && item.clients[0] && !item.moduleId);
                        };

                        $scope.isModuleNonClient = function (item) {
                            return !!((!item.clients || !item.clients[0]) && item.moduleId);
                        };

                        $scope.isModuleClient = function (item) {
                            return !!(item.clients && item.clients[0] && item.moduleId);
                        };

                        $scope.isGlobalGroup = function (group) {
                            return !group.moduleId;
                        };

                        $scope.isModularGroup = function (group) {
                            return !!group.moduleId;
                        };

                        $scope.isGlobalNonClientGroup = function (group) {
                            return $scope.isGlobalGroup(group) && group.clients && group.clients.length === 0;
                        };

                        $scope.isModularClientGroup = function (group) {
                            return $scope.isModularGroup(group) && group.clients && group.clients.length > 0;
                        };

                        /**
                         * On UI we support only Global Client groups, so we there is a chance that
                         * actor will be able to open a Global Client group that has parent Module Client group.
                         * It is not likely to happen because Module Client group should be created using API
                         * and linked to  Global Client group using API, but technically it is possible,
                         * so we should support this situation.
                         * @param  {group} item
                         * @return {boolean}
                         */
                        $scope.filterGlobalClientAndModuleClient = function (item) {
                            return $scope.isGlobalClient(item) || $scope.isModuleClient(item);
                        };

                        $scope.hasModuleClient = function () {
                            return _.some($scope.groups, $scope.isModuleClient);
                        };

                        $scope.globalClientOrModuleNonClient = function (item) {
                            return $scope.isGlobalClient(item) || $scope.isModuleNonClient(item);
                        };

                        $scope.groupsDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.authstatements.get + '?$expand=tipRole,tipGroup($expand=clients),tipSecurableSet($expand=items)'
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            change: function (e) {
                                // Promise here added for angular $digest loop to proper $scope updates,
                                // it doesn't returned anywhere
                                var listGroupsDefer = $q.defer();

                                listGroupsDefer.promise.then(function () {
                                    $scope.groups = [];
                                    $scope.selectedGroups = {};
                                    var func = !$scope.group.client.clientData ? $scope.isModuleNonClient : $scope.filterGlobalClientAndModuleClient;
                                    var groups = [];

                                    if (e.items.length) {
                                        e.items.forEach(function (item) {
                                            var isNew = true;
                                            groups.forEach(function (group) {
                                                if (group.id === item.tipGroupId) {
                                                    isNew = false;
                                                    group.authStatements.push(item);
                                                }
                                            });
                                            if (isNew) {
                                                item.tipGroup.authStatements = [item];
                                                groups.push(item.tipGroup);
                                            }
                                        });
                                    }
                                    if ($scope.selectedGroup.parents) {
                                        $scope.selectedGroup.parents.forEach(function (item) {
                                            var isNew = true;
                                            groups.forEach(function (group) {
                                                if (group.id === item.id) {
                                                    isNew = false;
                                                }
                                            });
                                            if (isNew) {
                                                item.authStatements = [];
                                                groups.push(item);
                                            }
                                        });
                                    }
                                    if (groups.length) {
                                        groups.forEach(function (item) {
                                            $scope.selectedGroups[item.id] = item;

                                            $scope.groups.push({
                                                id: item.id,
                                                name: item.name,
                                                authStatements: item.authStatements,
                                                moduleId: item.moduleId,
                                                clients: item.clients,
                                                roles: []
                                            });

                                            if ($scope.groupType === 1) {
                                                var selectedModulesIds = item.authStatements.map(function (item) {
                                                    return item.tipModuleId;
                                                }).filter(function (item) {
                                                    return item;
                                                }).concat($scope.selectedModules.list.map(function (item) {
                                                    return item.id;
                                                })).filter(function (item, i, self) {
                                                    return self.indexOf(item) === i;
                                                });

                                                $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                                    return selectedModulesIds.indexOf(item.id) > -1;
                                                });
                                            }
                                        });

                                        initInheritedRoles();
                                    }
                                });

                                listGroupsDefer.resolve();
                            },
                            serverFiltering: true
                        });

                        $scope.backToGroups = function () {
                            $state.go(adminState + '.aa.group-search', {
                                moduleId: $stateParams.muduleId,
                                groupId: $stateParams.groupId
                            });
                        };

                        $scope.updateGroup = function () {
                            if ($scope.manageGroupValidation.validate()) {
                                $scope.disabledActions = true;
                                tipLoader.start();

                                $scope.groupDataSource.data()[0].dirty = true;

                                _.each($scope.groupDataSource.data()[0].users, function (user) {
                                    delete user.dirty;
                                });

                                $q.all([$scope.groupDataSource.sync()]).then(function () {
                                    tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
                                    $scope.loadData();
                                }).catch(function (e) {
                                    errorService.handle(e);
                                }).finally(function () {
                                    $scope.disabledActions = false;
                                    tipLoader.stop();
                                });
                            }
                        };

                        var tipAccountTypes = {
                            '0': 'Undefined',
                            '1': 'Deloitte',
                            '2': 'Non-Deloitte',
                            '3': 'Service'
                        };

                        $scope.users = {
                            list: []
                        };
                        $scope.groups = [];
                        $scope.selectedGroups = {};
                        $scope.selectedModules = {list: []};

                        var newGroupTemplate = '';
                        $templateRequest('tip.portal/components/tip.aa.components/group/group/assign-parent-groups-popup/assign-parent-groups-popup.html').then(function (template) {
                            newGroupTemplate = template;
                            $scope.assignParentGroupsWindow.refresh();
                        });

                        $scope.assignParentGroupsOptions = {
                            minWidth: '1100px',
                            maxWidth: '1100px',
                            visible: false,
                            content: {
                                template: function () {
                                    return newGroupTemplate;
                                }
                            },
                            open: function () {
                                eventEmitter.emit('assign-groups-popup:open');
                            },
                            title: false,
                            draggable: false,
                            modal: true
                        };

                        $scope.assignGroups = function () {
                            $scope.assignParentGroupsWindow.center();
                            $scope.assignParentGroupsWindow.open();
                        };

                        $scope.assignGroupsClose = function () {
                            $scope.assignParentGroupsWindow.close();
                        };

                        $scope.updateParentGroups = function (groups) {
                            // sorting currently added in template by angular filter and only by group name
                            $scope.groups = groups;

                            preSelectModules();
                            initInheritedRoles();
                        };

                        $scope.removeGroup = function (groupId) {
                            $scope.groups = $scope.groups.filter(function (item) {
                                return item.id !== groupId;
                            });

                            initInheritedRoles();

                            delete $scope.selectedGroups[groupId];
                        };

                        $scope.goBack = function () {
                            $state.go(adminState + '.aa.group-search', {
                                moduleId: $scope.selectedModule.id,
                                queryString: $stateParams.queryString
                            });
                        };

                        function preSelectModules() {
                            if ($scope.groups.length) {
                                var selectedModulesIds = [];

                                $scope.groups.forEach(function (group) {
                                    group.authStatements && group.authStatements.forEach(function (item) {
                                        selectedModulesIds.push(item.tipModuleId);
                                    });
                                });

                                $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                    return selectedModulesIds.indexOf(item.id) > -1;
                                });
                            }
                        }

                        function initAuthStatements() {
                            $scope.assignRolesModules.forEach(function (assignRolesModule) {
                                assignRolesModule.inheritedRoles = [];
                            });

                            if ($scope.groups.length) {
                                $scope.groups.forEach(function (item) {
                                    item.authStatements.forEach(function (authStatement) {
                                        $scope.assignRolesModules.forEach(function (assignRolesModule) {
                                            if (assignRolesModule.module.id === authStatement.tipModuleId) {
                                                assignRolesModule.inheritedRoles.push({
                                                    id: authStatement.tipRole.id,
                                                    name: authStatement.tipRole.name,
                                                    group: {id: item.id, name: item.name}
                                                });
                                            }
                                        });
                                    });
                                });

                                // sort items
                                $scope.assignRolesModules.forEach(function (assignRolesModule) {
                                    assignRolesModule.inheritedRoles = assignRolesModule.inheritedRoles.sort(function (a, b) {
                                        if (a.name.toLowerCase() > b.name.toLowerCase()) {
                                            return 1;
                                        }
                                        if (a.name.toLowerCase() < b.name.toLowerCase()) {
                                            return -1;
                                        }
                                        if (a.group.name.toLowerCase() > b.group.name.toLowerCase()) {
                                            return 1;
                                        }
                                        if (a.group.name.toLowerCase() < b.group.name.toLowerCase()) {
                                            return -1;
                                        }
                                    });
                                });
                            }
                        }

                        function updateListOfRoles() {
                            var assignRoles = [];

                            if ($scope.assignRolesModules) {
                                $scope.assignRolesModules.forEach(function (moduleData) {
                                    assignRoles.push({
                                        module: moduleData.module,
                                        roles: moduleData.roles
                                    });
                                });
                            }

                            $scope.assignRolesModules = [];

                            $scope.selectedModules.list.forEach(function (selectedModule) {
                                var assignRole = assignRoles.filter(function (item) {
                                    return item.module.id === selectedModule.id;
                                })[0];
                                var item = {
                                    module: selectedModule,
                                    roles: [],
                                    groups: $scope.groups.filter(function (group) {
                                        return group.moduleId === selectedModule.id;
                                    }),
                                    inheritedRoles: []
                                };

                                assignRole && (item.roles = assignRole.roles);

                                $scope.assignRolesModules.push(item);
                            });
                        }

                        function initInheritedRoles() {
                            // sortGroups();
                            updateListOfRoles();

                            initAuthStatements();

                            initModulesFromAuthStatements();
                        }

                        $scope.authStatementsModules = [];

                        function initModulesFromAuthStatements() {
                            $q.all([moduleDefer.promise, groupDefer.promise]).then(function () {
                                var authStatementsModulesIds = $scope.assignRolesModules.map(function (moduleData) {
                                    if (moduleData.inheritedRoles && moduleData.inheritedRoles.length || moduleData.roles && moduleData.roles.length) {
                                        return moduleData.module.id;
                                    }
                                });

                                $scope.authStatementsModules = $scope.modules.filter(function (item) {
                                    return authStatementsModulesIds.indexOf(item.id) > -1
                                });

                                eventEmitter.emit('assign-users:init-modules', $scope.authStatementsModules);
                            });
                        }

                        eventEmitter.on($scope, 'manage-role:change', function () {
                            initModulesFromAuthStatements();
                        });

                        dirtyChecking.bind($scope, $scope.hasChanges);

                        function init() {
                            // $scope.selectedModule = $scope.moduleDataSource.data()[0];
                            $scope.selectedGroup = $scope.groupDataSource.data()[0];
                            $scope.group.client.clientData = $scope.selectedGroup.clients && $scope.selectedGroup.clients[0];

                            if (!$scope.group.client.clientData && $scope.selectedGroup.moduleId) {
                                $scope.groupType = groupTypes.moduleGlobal;
                            } else if ($scope.group.client.clientData && !$scope.selectedGroup.moduleId) {
                                $scope.groupType = groupTypes.clientGlobal;
                            } else if ($scope.group.client.clientData && $scope.selectedGroup.moduleId) {
                                $scope.groupType = groupTypes.moduleAndClientGlobal;
                            }

                            if ($scope.groupType === 2) {
                                $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                    return $scope.selectedGroup.moduleId === item.id;
                                });
                                $scope.moduleName = $scope.selectedModules.list[0].name;

                                updateListOfRoles();
                                initModulesFromAuthStatements();

                                $scope.currentGroupId = $stateParams.groupId;
                                $scope.isAssignGroupsPopupFiltersEmpty = true;
                                $scope.assignParentGroupBeforeSend = function (e, request) {
                                    if (request.url.indexOf('filter=') > -1) {
                                        request.url = request.url.replace('filter=', 'filter=not clients/any()+and+');
                                    } else {
                                        request.url += '&$filter=not clients/any()';
                                    }
                                };
                            } else if ($scope.groupType === 1) {
                                $scope.selectedModule.list = $scope.modules.filter(function (item) {
                                    return $stateParams.moduleId === item.id;
                                });
                                $scope.moduleName = $scope.selectedModule.list[0].name;
                                if ($scope.modules.length === 1) {
                                    $scope.selectedModules.list = $scope.modules;
                                    updateListOfRoles();
                                    initModulesFromAuthStatements();
                                }
                                $scope.isAssignGroupsPopupFiltersEmpty = true;
                                $scope.assignParentGroupBeforeSend = function (e, request) {
                                    if (request.url.indexOf('filter=') > -1) {
                                        request.url = request.url.replace('filter=', 'filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq null+and+id ne ' + $stateParams.groupId + '+and+');
                                    } else {
                                        request.url += '&$filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq null+and+id ne ' + $stateParams.groupId;
                                    }
                                };
                            } else if ($scope.groupType === 3) {
                                $scope.selectedModule.list = $scope.modules.filter(function (item) {
                                    return $scope.selectedGroup.moduleId === item.id;
                                });
                                $scope.moduleName = $scope.selectedModule.list[0].name;
                                if ($scope.modules.length === 1) {
                                    $scope.selectedModules.list = $scope.modules;
                                    updateListOfRoles();
                                    initModulesFromAuthStatements();
                                }
                                $scope.isAssignGroupsPopupFiltersEmpty = true;
                                $scope.assignParentGroupBeforeSend = function (e, request) {
                                    if (request.url.indexOf('filter=') > -1) {
                                        request.url = request.url.replace('filter=', 'filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq ' + $scope.selectedGroup.moduleId + '+and+id ne ' + $stateParams.groupId + '+and+');
                                    } else {
                                        request.url += '&$filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq ' + $scope.selectedGroup.moduleId + '+and+id ne ' + $stateParams.groupId;
                                    }
                                };
                            }

                            // initialize list of selected roles
                            if ($scope.selectedGroup.authStatements && $scope.selectedGroup.authStatements.length) {
                                var selectedModulesIds = $scope.selectedGroup.authStatements.map(function (item) {
                                    return item.tipModuleId;
                                });
                                $scope.selectedModules.list = $scope.modules.filter(function (item) {
                                    return selectedModulesIds.indexOf(item.id) > -1;
                                });

                                updateListOfRoles();
                                initModulesFromAuthStatements();

                                var listRoles = $scope.selectedGroup.authStatements.map(function (authStatement) {
                                    !authStatement.tipSecurableSet && (authStatement.tipSecurableSet = {items: []});

                                    return {
                                        tipUserId: null,
                                        tipGroupId: authStatement.tipGroupId,
                                        tipRoleId: authStatement.tipRoleId,
                                        tipModuleId: authStatement.tipModuleId,
                                        tipSecurableSet: authStatement.tipSecurableSet,
                                        tipRole: {
                                            id: authStatement.tipRole.id,
                                            name: authStatement.tipRole.name,
                                            availableToExternalUsers: authStatement.tipRole.availableToExternalUsers
                                        }
                                    };
                                });

                                $scope.assignRolesModules.forEach(function (moduleData) {
                                    moduleData.roles = [];
                                    var authList = listRoles.filter(function (item) {
                                        return moduleData.module.id === item.tipModuleId
                                    });

                                    authList.forEach(function (item) {
                                        moduleData.roles.push({
                                            role: item.tipRole,
                                            authStatement: item
                                        });
                                    });
                                });

                                latestState.authStatements = [];
                                var authStatements = [];

                                $scope.assignRolesModules.forEach(function (moduleData) {
                                    moduleData.roles && moduleData.roles.forEach(function (role) {
                                        authStatements.push(role.authStatement);
                                    });
                                });

                                latestState.authStatements = authStatements;
                            }

                            // initialize list of selected inherited roles
                            if ($scope.selectedGroup.parentIds.length) {
                                var filter = [];

                                $scope.selectedGroup.parentIds.forEach(function (item) {
                                    filter.push({field: 'tipGroupId', operator: 'eq', value: item});
                                });

                                $scope.groupsDataSource.filter({
                                    logic: 'or',
                                    filters: filter
                                });
                            }

                            // initialize list of selected users
                            if ($scope.selectedGroup.users.length) {
                                eventEmitter.emit('assign-users:init-users', $scope.selectedGroup.users);
                            }
                        }
                    }]
            };
        });
})();
