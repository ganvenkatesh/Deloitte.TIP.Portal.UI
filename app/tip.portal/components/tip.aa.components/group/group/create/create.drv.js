(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group')
        .directive('tipAaGroupCreate', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/group/group/create/create.html',
                scope: {},
                controller: ['$scope', '$q', '$state', '$stateParams', '$templateRequest', 'commonConfig', 'tipNotification', 'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.aa.handler.errorService', 'tip.portal.components.aa.event-emitter.eventEmitter',
                    'tipDialogFactory', 'tip.portal.components.aa.restrictions-manage.api', 'tip.aa.oidc.authService', 'portalConfigManager', 'portalConfig',
                    'tip.portal.components.aa.group.rm-roles', 'tip.portal.components.aa.service.dirty-checking',
                    function ($scope, $q, $state, $stateParams, $templateRequest, commonConfig, tipNotification, apiService, errorService,
                              eventEmitter, tipDialogFactory, restrictionsManager, authService, portalConfigManager, portalConfig, RMRoles,
                              dirtyChecking) {

                        // SETTINGS FOR MANAGE ROLES COMPONENT
                        $scope.RMRoles = RMRoles;
                        $scope.getManageRestrictionMessage = function () {
                            if ($scope.group.client.clientData) {
                                return 'You cannot assign role %role% to the group ' + $scope.group.name + ' because the role cannot be assigned to client groups.';
                            } else {
                                return 'You cannot assign role %role% to the group ' + $scope.group.name + ' because the group or its children has Non-Deloitte Users';
                            }
                        };
                        $scope.hasNonDeloitteUsers = function () {
                            if ($scope.group.client.clientData) {
                                return true;
                            } else {
                                var NON_DELOITTE_USER = 2;

                                return !!_.find($scope.users, function (item) {
                                    return item.accountType === NON_DELOITTE_USER;
                                });
                            }
                        };

                        var adminState = portalConfig.getCurrentModuleAdminState();
                        var modulesList;
                        var tipAccountTypes = {
                            '0': 'Undefined',
                            '1': 'Deloitte',
                            '2': 'Non-Deloitte',
                            '3': 'Service'
                        };
                        var modulesDefer = $q.defer();

                        if (!$stateParams.moduleId) {
                            $state.go(adminState + '.aa.group-search');
                        }

                        $scope.selectedModule = {
                            id: $stateParams.moduleId
                        };

                        $scope.currentSession = {
                            isTipAdmin: portalConfigManager.fullAccess,
                            isInternalUser: authService.isInternal,
                            isExternalUser: !authService.isInternal
                        };

                        $scope.isNDUandNotTA = $scope.currentSession.isExternalUser && !$scope.currentSession.isTipAdmin;

                        $scope.stepNo = 1;

                        $scope.group = {
                            name: '',
                            client: {
                                name: '',
                                loaded: false
                            },
                            forceDisableAssignClient: false
                        };

                        $scope.isRoleNotAvailable4NDU = false;
                        $scope.rolesNotAvailable4NDU = [];


                        $scope.authStatementsModules = [];
                        $scope.continue = function () {
                            switch ($scope.stepNo) {
                                case 1:
                                    if (!$scope.groupCreateValidation.validate() || (!$scope.group.client.clientData && $scope.isNDUandNotTA)) {
                                        return;
                                    }

                                    if ($scope.group.client.clientData) {
                                        $scope.isAssignGroupsPopupFiltersEmpty = true;
                                    } else {
                                        $scope.isAssignGroupsPopupFiltersEmpty = false;
                                    }

                                    initModulesFromAuthStatements();

                                    break;
                                case 3:
                                    if (!$scope.group.client.clientData && modulesList) {
                                        var currentModule = modulesList.filter(function (item) {
                                            return item.id === $stateParams.moduleId;
                                        })[0];

                                        $scope.selectedModules.list = [{
                                            id: currentModule.id,
                                            name: currentModule.name
                                        }];

                                        selectedModulesListChange();
                                    }
                                    break;
                            }

                            $scope.stepNo++;
                        };

                        $scope.assignParentGroupBeforeSend = function (e, request) {
                            if ($scope.isAssignGroupsPopupFiltersEmpty) {
                                if (request.url.indexOf('filter=') > -1) {
                                    request.url = request.url.replace('filter=', 'filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq null+and+');
                                } else {
                                    request.url += '&$filter=clients/any(x: x/id eq ' + $scope.group.client.clientData.id + ')+and+moduleId eq null';
                                }
                            } else {
                                if (request.url.indexOf('filter=') > -1) {
                                    request.url = request.url.replace('filter=', 'filter=not clients/any()+and+');
                                } else {
                                    request.url += '&$filter=not clients/any()';
                                }
                            }
                        };

                        $scope.back = function () {
                            $scope.stepNo--;

                            switch ($scope.stepNo) {
                                case 2:
                                    initModulesFromAuthStatements();
                                    break;
                            }
                        };

                        $scope.groupDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                create: {
                                    url: apiService.groups.get,
                                    type: 'POST'
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'create') {
                                        delete options.id;

                                        return JSON.stringify(options);
                                    }
                                }
                            },
                            change: function (e) {
                                if (e.action === 'sync') {
                                    dirtyChecking.unbind();

                                    $state.go(adminState + '.aa.group-manage', {
                                        moduleId: $scope.selectedModule.id,
                                        groupId: e.items[0].id,
                                        queryString: $stateParams.queryString
                                    });
                                }
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            }
                        });

                        $scope.createGroup = function () {
                            if (!$scope.groupCreateValidation.validate() || (!$scope.group.client.clientData && $scope.isNDUandNotTA)) {
                                return;
                            }

                            $scope.creatingGroupInProgress = true;

                            var authStatements = [];

                            $scope.assignRolesModules.forEach(function (moduleData) {
                                moduleData.roles && moduleData.roles.forEach(function (role) {
                                    authStatements.push(role.authStatement);
                                });
                            });

                            var group = {
                                name: $scope.group.name,
                                users: $scope.users.map(function (item) {
                                    return {id: item.id};
                                }),
                                parentIds: $scope.groups.map(function (item) {
                                    return item.id;
                                }),
                                authStatements: authStatements.filter(function (authStatement) {
                                    return !authStatement.tipGroupId;
                                }).map(function (authStatement) {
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
                                })
                            };
                            if ($scope.group.client.clientData) {
                                group.clients = [{
                                    id: $scope.group.client.clientData.id,
                                    clientType: $scope.group.client.clientData.clientType
                                }];
                            } else {
                                group.moduleId = $stateParams.moduleId;
                            }

                            $scope.groupDataSource.data().empty();
                            $scope.groupDataSource.add(group);

                            $q.all([$scope.groupDataSource.sync()]).then(function () {
                                tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
                                dirtyChecking.unbind();
                                $state.go(adminState + '.aa.group-search');
                            }).finally(function () {
                                $scope.creatingGroupInProgress = false;
                            });
                        };

                        var assignClientTemplate = '';

                        $templateRequest('tip.portal/components/tip.aa.components/group/group/create/assign-client-popup/assign-client-popup.html').then(function (template) {
                            assignClientTemplate = template;
                            $scope.assignClientWindow.refresh();
                        });

                        $scope.assignClientOptions = {
                            minWidth: '1100px',
                            maxWidth: '1100px',
                            visible: false,
                            content: {
                                template: function () {
                                    return assignClientTemplate;
                                }
                            },
                            title: false,
                            draggable: false,
                            modal: true
                        };

                        $scope.assignClient = function () {
                            var hasGroups = !!$scope.groups.length;
                            var users = $scope.users;
                            var hasNonDeloitteUsers = users.some(function (user) {
                                return user.accountType.toString() === '2';
                            });
                            var message = '';

                            // $scope.isRoleNotAvailable4NDU = !!_.find(moduleData.roles, function(item) { return !item.availableToExternalUsers; });
                            $scope.isRoleNotAvailable4NDU = false;
                            $scope.rolesNotAvailable4NDU = [];
                            $scope.assignRolesModules && $scope.assignRolesModules.forEach(function (module) {
                                module.roles.forEach(function (r) {
                                    if (r.role.availableToExternalUsers === false) {
                                        $scope.isRoleNotAvailable4NDU = true;
                                        $scope.rolesNotAvailable4NDU.push(r.role.name);
                                    }
                                });
                            });


                            if (hasGroups && hasNonDeloitteUsers) {
                                message = 'Please remove Non-Deloitte users and parent groups in order to change the client';
                            } else if (hasGroups) {
                                message = 'Please remove parent groups in order to change the client';
                            } else if (hasNonDeloitteUsers) {
                                message = 'Please remove Non-Deloitte users in order to change the client';
                            } else if ($scope.isRoleNotAvailable4NDU) {
                                message = 'Please remove Roles that are not available for Non-Deloitte users in order to assign the client.' +
                                    '<br /><br />' +
                                    'List of roles that are not available for Non-Deloitte users: <br />' +
                                    '<ul><li>' + $scope.rolesNotAvailable4NDU.join('</li><li>') + '</li></ul>' + '';
                            }

                            if (message) {
                                tipDialogFactory.confirmation({
                                    title: 'Confirmation',
                                    messages: [message],
                                    actions: [{
                                        label: 'Close',
                                        class: 'btn btn-secondary',
                                        action: function (dialogInstance) {
                                            dialogInstance.dismiss('cancel');
                                        }
                                    }]
                                });
                            } else {
                                $scope.assignClientWindow.center();
                                $scope.assignClientWindow.open();

                                eventEmitter.emit('assign-client-popup:open');
                            }
                        };

                        $scope.users = [];
                        $scope.groups = [];
                        $scope.selectedGroups = {};
                        $scope.assignRolesModules = [];
                        $scope.selectedModules = {list: []};

                        $scope.removeGroup = function (group) {
                            $scope.groups = $scope.groups.filter(function (item) {
                                return item.id !== group.id;
                            });

                            var groupIds = $scope.groups.reduce(function (prev, current) {
                                prev.push(current.id);
                                return prev.concat(current.parentIds.slice(0));
                            }, []).filter(function (item, i, self) {
                                return self.indexOf(item) === i;
                            });

                            $scope.assignRolesModules.forEach(function (assignRolesModule) {
                                assignRolesModule.inheritedRoles = assignRolesModule.inheritedRoles.filter(function (inheritedRole) {
                                    return groupIds.indexOf(inheritedRole.group.id) > -1;
                                });
                            });

                            delete $scope.selectedGroups[group.id];
                        };

                        $scope.assignGroups = function () {
                            $scope.assignParentGroupsWindow.center();
                            $scope.assignParentGroupsWindow.open();
                        };

                        $scope.assignGroupsClose = function () {
                            $scope.assignParentGroupsWindow.close();
                        };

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

                        $scope.updateParentGroups = function (groups) {
                            $scope.groups = groups;

                            preSelectModules();
                            initInheritedRoles();
                        };

                        $scope.authStatementsDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.authstatements.get + '?$expand=tipRole,tipGroup'
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                },
                                total: function (response) {
                                    return response.value.length;
                                }
                            },
                            change: function () {
                                var listRolesDefer = $q.defer();

                                listRolesDefer.promise.then(function () {
                                });

                                listRolesDefer.resolve();
                            },
                            serverFiltering: true
                        });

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
                                modulesList = this.dataSource.data();

                                selectedModulesListChange();

                                modulesDefer.resolve();
                            },
                            change: function () {
                                removeModuleHandler(selectedModulesPrevState, this.value()).then(function (moduleId) {
                                    var changeDefer = $q.defer();
                                    changeDefer.resolve();

                                    return changeDefer.promise.then(function () {
                                        if ($scope.group.client.clientData && moduleId) {
                                            $scope.assignRolesModules.some(function (moduleData) {
                                                if (moduleId === moduleData.module.id && moduleData.inheritedRoles.length) {
                                                    moduleData.roles = [];
                                                    $scope.selectedModules.list = modulesList.filter(function (item) {
                                                        return selectedModulesPrevState.indexOf(item.id) > -1;
                                                    });
                                                }
                                            });
                                        }

                                        initInheritedRoles();
                                    });
                                }).catch(function () {
                                    $scope.selectedModules.list = modulesList.filter(function (item) {
                                        return selectedModulesPrevState.indexOf(item.id) > -1;
                                    });
                                });
                            }
                        };

                        $scope.cancelChanges = function () {
                            $state.go(adminState + '.aa.group-search', {moduleId: $stateParams.moduleId, queryString: $stateParams.queryString});
                        };

                        dirtyChecking.bind($scope, hasChanges);

                        function hasChanges() {
                            return $scope.group.name ||
                                $scope.group.client.clientData ||
                                $scope.users.length ||
                                $scope.groups.length ||
                                $scope.assignRolesModules.length;
                        }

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

                        function preSelectModules() {
                            if ($scope.groups.length) {
                                var selectedModulesIds = [];

                                $scope.groups.forEach(function (group) {
                                    group.authStatements && group.authStatements.forEach(function (item) {
                                        selectedModulesIds.push(item.tipModuleId);
                                    });
                                });

                                $scope.selectedModules.list = modulesList.filter(function (item) {
                                    return selectedModulesIds.indexOf(item.id) > -1;
                                });
                            }
                        }

                        function selectedModulesListChange() {
                            var changeDefer = $q.defer();

                            changeDefer.resolve();

                            return changeDefer.promise.then(function () {
                                initInheritedRoles();
                            });
                        }

                        function initInheritedRoles() {
                            sortGroups();
                            updateListOfRoles();

                            initAuthStatements();
                        }

                        function updateListOfRoles() {
                            var assignRoles = [];

                            if ($scope.assignRolesModules) {
                                $scope.assignRolesModules.forEach(function (moduleData) {
                                    assignRoles.push({
                                        module: moduleData.module,
                                        roles: moduleData.roles
                                    })
                                });
                            }

                            $scope.assignRolesModules = [];

                            $scope.selectedModules.list.forEach(function (selectedModule) {
                                var assignRole = assignRoles.filter(function (item) {
                                    return item.module.id === selectedModule.id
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

                        function sortGroups() {
                            $scope.groups = $scope.groups.sort(function (a, b) {
                                if (a.module && b.module && a.module.name > b.module.name) {
                                    return 1;
                                }
                                if (a.module && b.module && a.module.name < b.module.name) {
                                    return -1;
                                }
                                if (a.name > b.name) {
                                    return 1;
                                }
                                if (a.name < b.name) {
                                    return -1;
                                }
                            });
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

                        function initModulesFromAuthStatements() {
                            modulesDefer.promise.then(function () {
                                var authStatementsModulesIds = $scope.assignRolesModules.map(function (moduleData) {
                                    if (moduleData.inheritedRoles && moduleData.inheritedRoles.length || moduleData.roles && moduleData.roles.length) {
                                        return moduleData.module.id;
                                    }
                                });

                                $scope.authStatementsModules = modulesList.filter(function (item) {
                                    return authStatementsModulesIds.indexOf(item.id) > -1
                                });

                                eventEmitter.emit('assign-users:init-modules', $scope.authStatementsModules);
                            });
                        }
                    }]
            };
        });
})();
