(function () {
    angular.module('tip.portal.components.aa.common-components').directive('tipAaAssignUsers', ['$q', '$templateRequest', 'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.restrictions-manage.api', 'tip.portal.components.aa.event-emitter.eventEmitter', 'tipDialogFactory', 'tip.aa.oidc.authService', 'aaId', 'portalNavigation',
        function ($q, $templateRequest, apiService, restrictionsManager, eventEmitter, tipDialogFactory, authService, aaId, portalNavigation) {

            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/common/common-components/assign-users/assign-users.html',
                scope: {
                    users: '=',
                    clientId: '=',
                    modules: '='
                },
                link: function (scope, element, attrs) {
                    scope.numberOfUsers = 0;
                    eventEmitter.on(scope, 'assign-users:init-users', function (users) {
                        scope.usersGroupManagmentDataSource = new kendo.data.DataSource({
                            data: users,
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            change: function () {
                                listOfUsersChange();
                            },
                            sort: { field: 'lastName', dir: 'asc' },
                            pageSize: 5
                        });
                    });

                    eventEmitter.on(scope, 'assign-users:init-modules', function (modules) {
                        scope.modules = modules;
                        listOfUsersChange();
                        scope.toggleMissingModulesFilter();
                    });

                    scope.toggleMissingModulesFilter = function () {
                        var filters = scope.usersGroupManagmentDataSource.filter();

                        if (scope.missingModulesFilterState) {
                            var filter = {
                                logic: 'or',
                                filters: []
                            };

                            if (scope.modules && scope.modules.length) {
                                scope.modules.forEach(function (module) {
                                    filter.filters.push({ field: 'modulesValue', operator: 'doesnotcontain', value: module.id });
                                });

                                if (filters && filters.filters) {
                                    filters.filters.push(filter);
                                } else {
                                    filters = filter;
                                }

                                scope.usersGroupManagmentDataSource.filter(filters);
                            }
                        } else {
                            if (filters) {
                                for (var i = filters.filters.length - 1; i >= 0; i--) {
                                    if (filters.filters[i].field && filters.filters[i].field === 'modulesValue' ||
                                        filters.filters[i].filters && filters.filters[i].filters[0].field === 'modulesValue') {
                                        filters.filters.splice(i, 1);
                                    }
                                }
                            } else {
                                filters = {};
                            }

                            scope.usersGroupManagmentDataSource.filter(filters);
                        }
                    };

                    scope.usersGroupManagmentDataSource = new kendo.data.DataSource({
                        data: scope.users,
                        schema: {
                            model: {
                                id: 'id'
                            }
                        },
                        change: function () {
                            listOfUsersChange();
                        },
                        sort: { field: 'lastName', dir: 'asc' },
                        pageSize: 5
                    });

                    var tipAccountTypes = {
                        '0': 'Undefined',
                        '1': 'Deloitte',
                        '2': 'Non-Deloitte',
                        '3': 'Service'
                    };

                    scope.usersGroupManagmentOptions = {
                        scrollable: true,
                        groupable: false,
                        filterable: {
                            extra: false
                        },
                        pageable: {
                            pageSizes: [5, 10, 15, 20],
                            pageSize: 5
                        },
                        toolbarButtons: {
                            treeView: false,
                            filterFavorites: false,
                            lockAll: false,
                            mostRecent: false,
                            checkAll: false,
                            columnManager: false,
                            presetsManager: false,
                            exportManager: false,
                            refresh: false,
                            customActions: [
                                {
                                    title: 'Assign Users',
                                    iconClass: 'glyphish-plus-circle',
                                    callback: function () {
                                        scope.assignUsers();
                                    }
                                },
                                {
                                    title: 'Reset filters',
                                    iconClass: 'reverted glyphish-revert',
                                    callback: function () {
                                        scope.missingModulesFilterState = false;
                                        scope.usersGroupManagmentDataSource.filter({});
                                        scope.usersGroupManagmentOptions.clearGridSearchBox();
                                    }
                                }
                            ]
                        },
                        actions: [{
                            title: 'Delete',
                            icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                            callback: function (dataItem) {
                                tipDialogFactory.confirmation({
                                    title: 'Remove the user from the group: ' + dataItem.firstName + ' ' + dataItem.lastName,
                                    messages: ['Are you sure you want to remove the user from the group?'],
                                    actions: [{
                                        label: 'Cancel',
                                        class: 'btn btn-secondary',
                                        action: function (dialogInstance) {
                                            dialogInstance.dismiss('cancel');
                                        }
                                    }, {
                                        label: 'Yes',
                                        class: 'btn btn-primary',
                                        action: function (dialogInstance) {
                                            dialogInstance.dismiss('cancel');
                                            scope.usersGroupManagmentDataSource.remove(dataItem);
                                        }
                                    }]
                                });
                            }
                        }],
                        columns: [
                            {
                                tipAction: true
                            }, {
                                field: 'firstName',
                                title: 'First name',
                                width: 200,
                                fullSearch: true
                            }, {
                                field: 'lastName',
                                title: 'Last name',
                                width: 200,
                                fullSearch: true
                            }, {
                                field: 'email',
                                title: 'Email',
                                width: 200,
                                fullSearch: true
                            }, {
                                field: 'name',
                                title: 'User Type',
                                filterable: false,
                                template: function (dataItem) {
                                    return tipAccountTypes[dataItem.accountType];
                                },
                                width: 200
                            }, {
                                field: 'userStatusDescription',
                                title: 'Status',
                                width: 200
                            }, {
                                field: 'modulesValue',
                                title: 'Modules',
                                filterable: false,
                                template: function (dataItem) {
                                    if (authService.moduleId === aaId) {
                                        // AA
                                        return '<div class="block-permissions">' + dataItem.modules.map(function (item) { return item.name; }).sort().join(', ') + '</div>';
                                    } else {
                                        // module context
                                        var currentModule = dataItem.modules.filter(function (item) {
                                            return item.id === authService.moduleId;
                                        })[0];

                                        if (currentModule) {
                                            return currentModule.name;
                                        } else {
                                            return '';
                                        }
                                    }
                                },
                                width: 200
                            }
                        ]
                    };

                    var newUserTemplate = '';
                    $templateRequest('tip.portal/components/tip.aa.components/common/common-components/assign-users/assign-users-popup/assign-users-popup.html').then(function (template) {
                        newUserTemplate = template;
                        scope.assignUsersWindow.refresh && scope.assignUsersWindow.refresh();
                    });

                    scope.assignUsersWindow = {
                        minWidth: '1250px',
                        maxWidth: '1250px',
                        visible: false,
                        content: {
                            template: function () {
                                return newUserTemplate;
                            }
                        },
                        open: function () {
                            eventEmitter.emit('assign-users-popup:open');
                        },
                        title: false,
                        draggable: false,
                        modal: true
                    };

                    scope.assignUsers = function () {
                        scope.assignUsersWindow.center();
                        scope.assignUsersWindow.open();
                    };

                    scope.assignUsersClose = function () {
                        scope.assignUsersWindow.close();
                    };

                    function listOfUsersChange() {
                        scope.users = scope.usersGroupManagmentDataSource.data();
                        scope.numberOfUsers = 0;

                        if (scope.users.length) {
                            scope.requredModulesIds = scope.modules.map(function (item) { return item.id; });

                            scope.users.forEach(function (user) {
                                if (!scope.requredModulesIds.every(function (id) {
                                    return user.modules.some(function (module) {
                                        return module.id === id;
                                    });
                                })) {
                                    scope.numberOfUsers++;
                                }
                            });

                            var modulesObj = {};
                            scope.modules.forEach(function (item) {
                                modulesObj[item.name] = item.id;
                            });

                            scope.users.forEach(function (item) {
                                var modulesValue = '';

                                if (item.modules && item.modules.length) {
                                    modulesValue = item.modules.map(function (item) { return modulesObj[item.name]; }).join(',');
                                }

                                item.modulesValue = modulesValue;
                            });
                        }

                        if (scope.modules && !scope.currentModule) {
                            scope.currentModule = portalNavigation.currentModule;
                            scope.isPlatformAdmin = scope.currentModule.id === aaId;
                        }

                        if (!scope.numberOfUsers) {
                            scope.missingModulesFilterState = false;
                        }
                    }
                }
            };
        }]);
})();
