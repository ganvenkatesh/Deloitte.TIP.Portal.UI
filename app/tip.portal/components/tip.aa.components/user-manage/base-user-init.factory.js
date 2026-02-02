(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage')
        .factory('tip.portal.components.aa.user-manage.base-user-init-factory', [
            '$state',
            '$templateRequest',
            '$q',
            'commonConfig',
            'tipNotification',
            'tipLoader',
            'tip.portal.components.aa.api.httpService',
            'tip.portal.components.aa.event-emitter.eventEmitter',
            'tip.portal.components.aa.handler.errorService',
            'tip.portal.components.aa.end-point.end-point-service',
            'tip.portal.components.aa.current-session.current-session-service',
            'tip.portal.components.aa.api.group-service',
            'tip.portal.components.aa.restrictions-manage.api',
            function ($state,
                      $templateRequest,
                      $q,
                      commonConfig,
                      tipNotification,
                      tipLoader,
                      httpService,
                      eventEmitter,
                      errorService,
                      apiService,
                      currentSession,
                      apiGroups,
                      restrictionsManager) {

                return function ($scope, RMRoles) {
                    var self = this;

                    var rolesGrid;
                    var groupsGrid;
                    var userId;

                    self.setUserId = function (id) {
                        userId = id;
                    };

                    self.getUserId = function () {
                        return userId;
                    };

                    self.hasChanges = function (details) {
                        for (var prop in self.latestState) {
                            if (prop === 'modules') {
                                if (self.latestState.modules.length !== $scope.selectedModules.list.length) {
                                    return true;
                                }
                                if (!$scope.selectedModules.list.every(function (item) {
                                        return self.latestState.modules.indexOf(item.id) !== -1;
                                    })) {
                                    return true;
                                }
                            } else {
                                if (self.latestState[prop] === null || self.latestState[prop] === undefined) {
                                    self.latestState[prop] = '';
                                }

                                details[prop] === null && (details[prop] = '');
                                details[prop] === undefined && (details[prop] = '');
                                if (self.latestState[prop] !== details[prop]) {
                                    return true;
                                }
                            }
                        }
                    };

                    $scope.hideRoles = (currentSession.isExternalUser && !currentSession.isTipAdminUser);
                    $scope.RMRoles = RMRoles;
                    $scope.manageRestrictionMessage = '';
                    $scope.presets = [];
                    $scope.userDetails = {};
                    $scope.selectedModules = {list: []};
                    $scope.groups = [];
                    $scope.selectedGroups = {};
                    $scope.assignRolesModules = [];
                    $scope.assignGroupsRunOptions = {};


                    init();

                    self.setManageRestrictionMessage = setManageRestrictionMessage;

                    function setManageRestrictionMessage(message) {
                        $scope.manageRestrictionMessage = message;
                    }

                    $scope.moduleSelectDataSource = new kendo.data.DataSource({
                        data: []
                    });

                    function init() {
                        // Manages tabs selection depending on action in user search selected
                        if ($state.params.tab === 'profile') {
                            $scope.activeTabIndex = 0;
                        } else if ($state.params.tab === 'security') {
                            $scope.activeTabIndex = 2;
                        }
                    }

                    //---------------------------------------------------roles--------------------------------------------//
                    $scope.modelForRoleSelectedId = '';

                    $scope.moduleSelectOptions = {
                        placeholder: 'Select Module ...',
                        dataTextField: 'name',
                        dataValueField: 'id',
                        valuePrimitive: true,
                        dataBound: function () {
                        },
                        change: function (e) {
                            $scope.modelForRoleSelectedId = e.sender.value();
                        }
                    };

                    self.getModulesForRoles = function () {

                        var selectedModuleIds = $scope.selectedModules.list.map(function (item) {
                            return item.id;
                        });
                        var modulesForRoles = $scope.modules
                            .filter(function (item) {
                                return selectedModuleIds.indexOf(item.id) !== -1;
                            })
                            .sort(function (a, b) {
                                return a.name > b.name;
                            });
                        $scope.moduleSelectDataSource.data(modulesForRoles);
                        return modulesForRoles;
                    };

                    self.initRolesDataSource = initRolesDataSource;

                    function initRolesDataSource() {
                        $scope.rolesDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.user.getAuthStatements(self.getUserId()) + '?$expand=tipModule,tipRole,tipGroup($expand=clients),tipSecurableSet($expand=items)'
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'read') {
                                        var json = commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                        if (json.$filter && json.$filter.indexOf('tipGroup/clients') > -1) {
                                            var strings = json.$filter.split('contains(tipGroup/clients'),
                                                filter = strings[0],
                                                i = 1;
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipGroup/clients/any(client: contains(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('startswith(tipGroup/clients');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipGroup/clients/any(client: startswith(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('endswith(tipGroup/clients');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipGroup/clients/any(client: endswith(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('tipGroup/clients eq null');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'not tipGroup/clients/any()' + strings[i];
                                            }

                                            strings = filter.split('tipGroup/clients eq');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipGroup/clients/any(client: client/name eq' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('tipGroup/clients ne');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipGroup/clients/any(client: client/name ne' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            json.$filter = filter;

                                        }
                                        if (json.$filter && json.$filter.indexOf('tipModule') > -1) {
                                            var strings = json.$filter.split('contains(tipModule'),
                                                filter = strings[0],
                                                i = 1;
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'contains(tipModule/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('tipModule eq');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipModule/name eq' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('tipModule ne');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'tipModule/name ne' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            json.$filter = filter;
                                        }
                                        return json;
                                    } else {
                                        return JSON.stringify(options);
                                    }
                                }
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            pageSize: 10,
                            serverPaging: true,
                            serverFiltering: true,
                            serverSorting: true
                        });

                        $scope.rolesOptions = {
                            autoBind: true,
                            scrollable: true,
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: false,
                                checkAll: false,
                                columnManager: false,
                                presetsManager: false,
                                exportManager: false,
                                refresh: true
                            },
                            filterable: {
                                extra: false,
                                operators: {
                                    string: {
                                        eq: 'Is equal to',
                                        neq: 'Is not equal to',
                                        startswith: 'Starts with',
                                        contains: 'Contains',
                                        doesnotcontain: 'Does not contain',
                                        endswith: 'Ends with',
                                        isnull: 'Is empty',
                                        isnotnull: 'Is not empty'
                                    }
                                }
                            },
                            dataBound: function () {
                                if (!rolesGrid) {
                                    rolesGrid = $('#rolesGrid');
                                }
                            },
                            actions: [
                                {
                                    title: 'View Restrictions',
                                    icon: '<i class="glyphish-eye action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        var selectedModule = _.find($scope.modules, function (module) {
                                            return module.id === dataItem.tipRole.tipModuleId;
                                        });

                                        var modal = restrictionsManager($scope.RMRoles).edit(selectedModule, {authStatements: [dataItem]}, dataItem.tipRoleId, true);

                                        modal.result.then(function (data) {
                                            if (data && data.authStatements) {
                                                tipLoader.start();
                                                httpService.put(apiService.authstatements.put + '(' + dataItem.id + ')', data.authStatements[0])
                                                    .then(function () {
                                                        $scope.rolesDataSource.read();
                                                    })
                                                    .catch(function (e) {
                                                        errorService.handle(e);
                                                    })
                                                    .finally(function () {
                                                        tipLoader.stop();
                                                    });
                                            }
                                        });
                                    }
                                }, {
                                    title: 'Manage Restrictions',
                                    icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        var selectedModule = _.find($scope.modules, function (module) {
                                            return module.id === dataItem.tipRole.tipModuleId;
                                        });

                                        var modal = restrictionsManager($scope.RMRoles).edit(selectedModule, {authStatements: [dataItem]}, dataItem.tipRoleId, false);

                                        modal.result.then(function (data) {
                                            if (data && data.authStatements) {
                                                tipLoader.start();
                                                httpService.put(apiService.authstatements.put + '(' + dataItem.id + ')', data.authStatements[0])
                                                    .then(function () {
                                                        $scope.rolesDataSource.read();
                                                    })
                                                    .catch(function (e) {
                                                        errorService.handle(e);
                                                    })
                                                    .finally(function () {
                                                        tipLoader.stop();
                                                    });
                                            }
                                        });
                                    },
                                    enabled: function (item) {
                                        return !item.tipGroup;
                                    }
                                }, {
                                    title: 'Remove',
                                    icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        tipLoader.start();
                                        httpService.delete(apiService.authstatements.delete + '(' + dataItem.id + ')')
                                            .then(function () {
                                                $scope.rolesDataSource.read();
                                            })
                                            .catch(function (e) {
                                                errorService.handle(e);
                                            })
                                            .finally(function () {
                                                tipLoader.stop();
                                            });
                                    },
                                    enabled: function (item) {
                                        return !item.tipGroup;
                                    }
                                }
                            ],
                            columns: [
                                {tipAction: true},
                                {
                                    field: 'tipRole.name',
                                    title: 'Role Name',
                                    fullSearch: true,
                                    sortable: false,
                                    width: 400
                                }, {
                                    field: 'tipModule',
                                    fullSearch: true,
                                    title: 'Role Module',
                                    filterable: {
                                        extra: false,
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Module -',
                                                dataSource: $scope.modules,
                                                dataTextField: 'name',
                                                dataValueField: 'name'
                                            });
                                        }
                                    },
                                    sortable: false,
                                    template: function (dataItem) {
                                        return dataItem.tipModule && dataItem.tipModule.name || '';
                                    }
                                }, {
                                    field: 'tipGroup.name',
                                    fullSearch: true,
                                    title: 'Group',
                                    sortable: false,
                                    template: function (dataItem) {
                                        return _.escape(dataItem.tipGroup) && _.escape(dataItem.tipGroup.name) || '';
                                    }
                                }, {
                                    field: 'tipGroup.clients',
                                    fullSearch: true,
                                    title: 'Client',
                                    sortable: false,
                                    template: function (dataItem) {
                                        return _.escape(dataItem.tipGroup) && _.escape(dataItem.tipGroup.clients) && _.escape(dataItem.tipGroup.clients[0]) && _.escape(dataItem.tipGroup.clients[0].name) || '';
                                    }
                                }, {
                                    field: 'tipGroup.moduleId',
                                    title: 'Group Module',
                                    filterable: {
                                        extra: false,
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Module -',
                                                dataSource: $scope.modules,
                                                dataTextField: 'name',
                                                dataValueField: 'id'
                                            });
                                        }
                                    },
                                    sortable: false,
                                    template: function (dataItem) {
                                        var groupModule = dataItem.tipGroup && dataItem.tipGroup.moduleId ? _.find($scope.modules, function (module) {
                                            return module.id === dataItem.tipGroup.moduleId;
                                        }) : null;
                                        return groupModule && groupModule.name || '';
                                    }
                                }
                            ]
                        };

                    }

                    $scope.assignRole = function () {
                        if ($scope.modelForRoleSelectedId) {
                            var selectedModule = _.find($scope.modules, function (module) {
                                return module.id === $scope.modelForRoleSelectedId;
                            });

                            tipLoader.start();
                            httpService.get(apiService.user.getAuthStatements(self.getUserId()) + '?$expand=tipRole&$filter=(tipModuleId+eq+' + $scope.modelForRoleSelectedId + '+and+tipGroupId+eq+null)')
                                .then(function (response) {
                                    tipLoader.stop();
                                    var modal = restrictionsManager($scope.RMRoles).add(
                                        selectedModule,
                                        {authStatements: response.value},
                                        $scope.manageRestrictionMessage,
                                        false
                                    );

                                    modal.result.then(function (data) {
                                        if (data && data.authStatements) {
                                            tipLoader.startComponentLoader(rolesGrid, 'sm');
                                            var authStatement;
                                            data.authStatements.forEach(function (as) {
                                                if (!as.tipUserId) {
                                                    authStatement = as;
                                                    authStatement.tipUserId = userId;
                                                }
                                            });
                                            if (authStatement) {
                                                httpService.post(apiService.authstatements.post, authStatement)
                                                    .then(function () {
                                                        $scope.rolesDataSource.read();
                                                    })
                                                    .catch(function (e) {
                                                        errorService.handle(e);
                                                    })
                                                    .finally(function () {
                                                        tipLoader.stopComponentLoader(rolesGrid);
                                                    });
                                            } else {
                                                tipLoader.stopComponentLoader(rolesGrid);
                                            }
                                        }
                                    });
                                });
                        }
                    };

                    //---------------------------------------------------groups--------------------------------------------//

                    $scope.assignGroupsRunOptionsDefaults = {
                        global: false,
                        gridClientColumn: false,
                        hideModuleSelector: false,
                        anyClient: false,
                        module: false,
                        customFilters: false,
                        preselectModuleId: false,
                        client: false
                    };
                    $scope.isGlobalGroup = apiGroups.isGlobalGroup;
                    $scope.isGlobalNonClientGroup = apiGroups.isGlobalNonClientGroup;
                    $scope.isModularGroup = apiGroups.isModularGroup;
                    $scope.isModularClientGroup = apiGroups.isModularClientGroup;
                    $scope.isModularGroupsPresented = function () {
                        return !!_.find($scope.groups, $scope.isModularGroup);
                    };

                    self.initGroupsDataSource = initGroupsDataSource;

                    function initGroupsDataSource(isDeloitteUser) {
                        $scope.groupsDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.user.getGroups(self.getUserId()) + '?$expand=module,clients,parents'
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'read') {
                                        var json = commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                        if (json.$filter && json.$filter.indexOf('clients') > -1) {
                                            var strings = json.$filter.split('contains(clients'),
                                                filter = strings[0],
                                                i = 1;
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'clients/any(client: contains(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('startswith(clients');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'clients/any(client: startswith(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('endswith(clients');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'clients/any(client: endswith(client/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('clients eq null');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'not clients/any()' + strings[i];
                                            }

                                            strings = filter.split('clients eq');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'clients/any(client: client/name eq' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')')) + ')';
                                            }

                                            strings = filter.split('clients ne');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'clients/any(client: client/name ne' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')')) + ')';
                                            }

                                            json.$filter = filter;
                                        }
                                        if (json.$filter && json.$filter.indexOf('module') > -1) {
                                            var strings = json.$filter.split('contains(module'),
                                                filter = strings[0],
                                                i = 1;
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'contains(module/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('module eq');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'module/name eq' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('module ne');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'module/name ne' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            json.$filter = filter;
                                        }
                                        if (json.$filter && json.$filter.indexOf('parents') > -1) {
                                            var strings = json.$filter.split('contains(parents'),
                                                filter = strings[0],
                                                i = 1;
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'parents/any(parent: contains(parent/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('startswith(parents');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'parents/any(parent: startswith(parent/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('endswith(parents');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'parents/any(parent: endswith(parent/name' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    ')' +
                                                    strings[i].slice(strings[i].indexOf(')'));
                                            }

                                            strings = filter.split('parents eq null');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'not parents/any()' + strings[i];
                                            }

                                            strings = filter.split('parents eq');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'parents/any(parent: parent/name eq' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')')) + ')';
                                            }

                                            strings = filter.split('parents ne');
                                            filter = strings[0];
                                            for (i = 1; i < strings.length; i++) {
                                                filter += 'parents/any(parent: parent/name ne' +
                                                    strings[i].slice(0, strings[i].indexOf(')')) +
                                                    strings[i].slice(strings[i].indexOf(')')) + ')';
                                            }

                                            json.$filter = filter;
                                        }
                                        return json;
                                    } else {
                                        return JSON.stringify(options);
                                    }
                                }
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            sort: {field: 'name', dir: 'asc'},
                            pageSize: 10,
                            serverPaging: true,
                            serverFiltering: true,
                            serverSorting: true
                        });

                        $scope.groupsOptions = {
                            autoBind: true,
                            scrollable: true,
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: false,
                                checkAll: false,
                                columnManager: false,
                                presetsManager: false,
                                refresh: true,
                                exportManager: false,
                                customActions: isDeloitteUser ? [
                                    {
                                        title: 'Add Module Group',
                                        iconClass: 'glyphish-plus-circle',
                                        callback: function () {
                                            $scope.assignGroups({module: true});
                                        }
                                    },
                                    {
                                        title: 'Add Global Group',
                                        iconClass: 'glyphish-plus-rounded-square',
                                        callback: function () {
                                            $scope.assignGroups({
                                                global: true,
                                                hideModuleSelector: true,
                                                gridClientColumn: true,
                                                anyClient: true
                                            });
                                        }
                                    }
                                ] : [
                                    {
                                        title: 'Add Global Group',
                                        iconClass: 'glyphish-plus-rounded-square',
                                        callback: function () {
                                            $scope.assignGroups({
                                                global: true,
                                                hideModuleSelector: true,
                                                gridClientColumn: true
                                            });
                                        }
                                    }
                                ]
                            },
                            filterable: {
                                extra: false,
                                operators: {
                                    string: {
                                        eq: 'Is equal to',
                                        neq: 'Is not equal to',
                                        startswith: 'Starts with',
                                        contains: 'Contains',
                                        doesnotcontain: 'Does not contain',
                                        endswith: 'Ends with',
                                        isnull: 'Is empty',
                                        isnotnull: 'Is not empty'
                                    }
                                }
                            },
                            dataBound: function () {
                                if (!groupsGrid) {
                                    groupsGrid = $('#groupsGrid');
                                }
                            },
                            actions: [
                                {
                                    title: 'Remove',
                                    icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        tipLoader.start();
                                        httpService.put(apiService.user.putGroupsToUser(self.getUserId()),
                                            {
                                                request: {
                                                    groupId: dataItem.id,
                                                    assign: false
                                                }
                                            })
                                            .then(function () {
                                                $scope.groupsDataSource.read();
                                                $scope.rolesDataSource.read();
                                            })
                                            .catch(function (e) {
                                                errorService.handle(e);
                                            })
                                            .finally(function () {
                                                tipLoader.stop();
                                            });
                                    }
                                }
                            ],
                            columns: [
                                {tipAction: true},
                                {
                                    field: 'name',
                                    title: 'Group Name',
                                    fullSearch: true,
                                    width: 400
                                }, {
                                    field: 'clients',
                                    title: 'Client',
                                    fullSearch: true,
                                    sortable: false,
                                    template: function (dataItem) {
                                        return _.escape(dataItem.clients) && _.escape(dataItem.clients[0]) && _.escape(dataItem.clients[0].name) || '';
                                    }
                                }, {
                                    field: 'module',
                                    title: 'Module',
                                    fullSearch: true,
                                    sortable: false,
                                    filterable: {
                                        extra: false,
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Module -',
                                                dataSource: $scope.modules,
                                                dataTextField: 'name',
                                                dataValueField: 'name'
                                            });
                                        }
                                    },
                                    template: function (dataItem) {
                                        return dataItem.module && dataItem.module.name || '';
                                    }
                                }, {
                                    field: 'parents',
                                    title: 'Parent Group',
                                    fullSearch: true,
                                    sortable: false,
                                    template: function (dataItem) {
                                        if (dataItem.parents && dataItem.parents.length) {
                                            var parents = dataItem.parents.filter(function (item) {
                                                return item.name;
                                            }).sort().map(function (item) {
                                                return '<span class="tip-tag tag-disabled" title="' + item.name + '">' + item.name + '</span>';
                                            });

                                            return '<div class="block-permissions">' + parents.join('') + '</div>';
                                        }
                                        else {
                                            return '';
                                        }
                                    }
                                }
                            ]
                        };

                    }

                    var newGroupTemplate = '';

                    $templateRequest('tip.portal/components/tip.aa.components/user-manage/assign-groups-popup/assign-groups.html').then(function (template) {
                        newGroupTemplate = template;
                        $scope.assignGroupsWindow.refresh();
                    });

                    $scope.assignGroupsOptions = {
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
                        close: function () {
                            eventEmitter.emit('assign-groups-popup:close');
                        },
                        title: false,
                        draggable: false,
                        modal: true
                    };

                    $scope.assignGroupsClose = function () {
                        $scope.assignGroupsWindow.close();
                    };

                    $scope.assignGroups = function (options) {
                        _.extend($scope.assignGroupsRunOptions, $scope.assignGroupsRunOptionsDefaults, options);

                        if ($scope.assignGroupsRunOptions.global) {
                            // Add new button should open Add Group popup where table displays only Global Client groups for all clients
                            // (can be filtered on backend based on actor access level, Global Non-Client groups are not available on UI)
                            $scope.assignGroupsRunOptions.customFilters = {
                                logic: 'and',
                                filters: [{
                                    field: 'moduleId',
                                    operator: 'eq',
                                    value: null // only Global Client groups
                                }, {
                                    field: 'clients/any()', // Global Non-Client groups are not available on UI
                                    operator: 'eq',
                                    value: {
                                        toString: function () {
                                            return 'true';
                                        }
                                    }
                                }]
                            };
                        }
                        if ($scope.assignGroupsRunOptions.module) {
                            $scope.assignGroupsRunOptions.customFilters = {
                                field: 'clients/any()',
                                operator: 'eq',
                                value: {
                                    toString: function () {
                                        return 'false';
                                    }
                                }
                            };
                            $scope.assignGroupsRunOptions.preselectModuleId = ($scope.selectedModules.list[0] && $scope.selectedModules.list[0].id) || undefined;
                        }

                        $scope.assignGroupsWindow.center();
                        $scope.assignGroupsWindow.open();
                    };


                    $scope.updateGroupsByModule = function (selectedModule, groupsToAdd, groupsToRemove) {
                        tipLoader.startComponentLoader(groupsGrid, 'sm');
                        tipLoader.startComponentLoader(rolesGrid, 'sm');
                        var listOfPromises = [];
                        groupsToAdd.forEach(function (group) {
                            listOfPromises.push(httpService.put(apiService.user.putGroupsToUser(self.getUserId()),
                                {
                                    request: {
                                        groupId: group.id,
                                        assign: true
                                    }
                                }).catch(function (e) {
                                    errorService.handle(e);
                                })
                            );
                        });

                        groupsToRemove.forEach(function (group) {
                            listOfPromises.push(httpService.put(apiService.user.putGroupsToUser(self.getUserId()),
                                {
                                    request: {
                                        groupId: group.id,
                                        assign: false
                                    }
                                }).catch(function (e) {
                                    errorService.handle(e);
                                })
                            );
                        });

                        $q.all(listOfPromises)
                            .then(function () {

                            })
                            .finally(function () {
                                $scope.groupsDataSource.read();
                                $scope.rolesDataSource.read();
                                tipLoader.stopComponentLoader(groupsGrid);
                                tipLoader.stopComponentLoader(rolesGrid);
                            });
                    };


                };
            }]);
})();
