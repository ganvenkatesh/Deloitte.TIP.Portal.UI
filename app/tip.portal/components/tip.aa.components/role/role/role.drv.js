(function () {
    'use strict';

    angular.module('tip.portal.components.aa.role')
        .directive('tipAaRoleSearch', [function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/role/role/role.html',
                scope: {
                    configuration: '=?'
                },
                controller: [
                    '$scope',
                    '$q',
                    '$state',
                    '$stateParams',
                    '$window',
                    'tipDialogFactory',
                    'commonConfig',
                    'tip.aa.oidc.authService',
                    'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.aa.handler.errorService',
                    'tipNotification',
                    'portalConfig',
                    'User',
                    'tipGridCollection',
                    'portalNavigation',
                    'tipSecurity',
                    function ($scope, $q, $state, $stateParams, $window, tipDialogFactory, commonConfig, authService, apiService,
                              errorService, tipNotification, portalConfig, UserProfile, tipGridCollection, portalNavigation, tipSecurity) {
                        $scope.presets = [];

                        $scope.PLATFORM_ADMIN = '98e052a4-b764-4229-8d5c-d0e9f08e4fb3';
                        $scope.CURRENT_MODULE = portalConfig.getCurrentModuleID();

                        var adminState = portalConfig.getCurrentModuleAdminState();
                        // set up configurations
                        $scope.configuration = angular.merge({
                            module: {
                                disabled: false
                            },
                            add: {
                                disabled: false
                            },
                            edit: {
                                disabled: false
                            },
                            delete: {
                                disabled: false
                            }
                        }, $scope.configuration);

                        var permissionDefer = $q.defer();
                        var moduleDefer = $q.defer();

                        var self = this;

                        $scope.permissionsDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: function () {
                                        return apiService.permissions.get + '?$expand=tipAction,tipResourceType';
                                    }
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            change: function () {
                                // sort permissions
                                self.permissions = $scope.permissionsDataSource.data().sort(function (a, b) {
                                    if (a.tipResourceType.name > b.tipResourceType.name) {
                                        return 1;
                                    }
                                    if (a.tipResourceType.name < b.tipResourceType.name) {
                                        return -1;
                                    }

                                    if (a.name && b.name) {
                                        if (a.name > b.name) {
                                            return 1;
                                        }
                                        if (a.name < b.name) {
                                            return -1;
                                        }
                                    }

                                    if (a.name && !b.name) {
                                        if (a.name > b.tipAction.name) {
                                            return 1;
                                        }
                                        if (a.name < b.tipAction.name) {
                                            return -1;
                                        }
                                    }

                                    if (!a.name && b.name) {
                                        if (a.tipAction.name > b.name) {
                                            return 1;
                                        }
                                        if (a.tipAction.name < b.name) {
                                            return -1;
                                        }
                                    }

                                    if (a.tipAction.name > b.tipAction.name) {
                                        return 1;
                                    }
                                    if (a.tipAction.name < b.tipAction.name) {
                                        return -1;
                                    }
                                });

                                permissionDefer.resolve();
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            serverFiltering: true
                        });

                        $scope.permissionsDataSource.read();

                        $scope.permissionsByModule = [];
                        $scope.changeSelectedModule = function () {
                            if (!$scope.moduleSelectedId) {
                                return;
                            }
                            $window.localStorage.setItem('moduleSelectedId', $scope.moduleSelectedId);
                            $state.transitionTo(adminState + '.aa.role-search', {
                                    state: adminState + '.aa.role-search',
                                    moduleId: $scope.moduleSelectedId
                                }, {
                                    location: true,
                                    inherit: true,
                                    relative: $state.$current,
                                    notify: false
                                }
                            );
                            $scope.searchText = '';

                            $q.all([permissionDefer.promise]).then(function () {
                                var filter = {
                                    field: 'tipModuleId',
                                    operator: 'eq',
                                    value: $scope.moduleSelectedId
                                };
                                $scope.roleDataSource.filter(filter);
                                changeUrlByModuleId($scope.moduleSelectedId);
                            });
                        };

                        $scope.onEnter = function (event) {
                            if (event.which === 13) {
                                $scope.search();
                            }
                        };

                        $scope.search = function () {
                            $q.all([permissionDefer.promise]).then(function () {
                                $scope.roleDataSource.filter([
                                    {field: 'tipModuleId', operator: 'eq', value: $scope.moduleSelectedId},
                                    {field: 'name', operator: 'contains', value: $scope.searchText}
                                ]);

                                $state.transitionTo(adminState + '.aa.role-search',
                                    {
                                        moduleId: $scope.moduleSelectedId,
                                        queryString: $scope.searchText
                                    },
                                    {
                                        location: true,
                                        inherit: true,
                                        relative: $state.$current,
                                        notify: false
                                    }
                                );
                            });
                        };

                        $scope.roleDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.roles.get + '?$expand=permissions($select=id)'
                                },
                                destroy: {
                                    url: function (options) {
                                        return apiService.roles.get + '(' + options.id + ')';
                                    },
                                    type: 'DELETE'
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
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

                        var addRolesBtnVisibility = tipSecurity.checkPermissions({
                            operator: 'and',
                            permissions: [
                                tipSecurity.PERMISSION_SET.CREATE_ROLE,
                                tipSecurity.PERMISSION_SET.READ_PERMISSION,
                                tipSecurity.PERMISSION_SET.MANAGE_GROUP,
                                tipSecurity.PERMISSION_SET.MANAGE_NON_DELOITTE_USER
                            ]
                        });

                        $scope.roleOptions = {
                            autoBind: false,
                            scrollable: true,
                            groupable: false,
                            filterable: false,
                            noRecords: {
                                template: 'No data available.'
                            },
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: false,
                                checkAll: false,
                                columnManager: false,
                                presetsManager: false,
                                exportManager: true,
                                refresh: false,
                                customActions: addRolesBtnVisibility ? [
                                    {
                                        title: 'Add role',
                                        iconClass: 'glyphish-plus-circle',
                                        callback: function () {
                                            if ($scope.moduleSelectedId) {
                                                $scope.addRole();
                                            }
                                        }
                                    }
                                ] : undefined
                            },
                            export: {
                                defaults: {
                                    excel: true,
                                    pdf: false
                                }
                            },
                            actions: [{
                                title: 'Edit Role',
                                icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                callback: function (dataItem) {
                                    $scope.editRole(dataItem);
                                }
                            }, {
                                title: 'Delete Role',
                                icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                callback: function (dataItem) {
                                    $scope.delete(dataItem);
                                }
                            }
                            ],
                            columns: [{
                                tipAction: true,
                                groupable: false,
                                sortable: false,
                                width: 50
                            }, {
                                field: 'name',
                                title: 'Name',
                                groupable: false,
                                sortable: false,
                                width: 150,
                                template: '<a href="" ng-click="executors.name(dataItem)" ng-bind="dataItem.name" ng-class="\'tipui-anchor\'">#: name #</a>',
                                executor: function (dataItem) {
                                    $scope.editRole(dataItem);
                                },
                                fullSearch: true
                            }, {
                                title: 'Permissions',
                                groupable: false,
                                sortable: false,
                                width: 350,
                                template: function (dataItem) {
                                    var result = '';
                                    var permissions = self.permissions.map(function (item) {
                                        if (dataItem.permissions.some(function (dataItem) {
                                                if (item.id === dataItem.id) {
                                                    return true;
                                                }
                                            })) {
                                            return (item.name ? item.name : item.tipAction.name + ' ' + item.tipResourceType.name) + (item.isShared ? ' (Shared)' : '');
                                        }
                                    }).filter(function (item) {
                                        return item;
                                    }).sort().map(function (item) {
                                        return '<span class="tip-tag tag-disabled" title="' + item + '">' + item + '</span>';
                                    });

                                    return '<div class="block-permissions">' + permissions.join('') + '</div>';
                                }
                            }
                            ]
                        };

                        $scope.moduleSelect = {
                            dataBound: function () {
                                $scope.modules = this.dataSource.data();
                                if (!$scope.moduleSelectedId) {
                                    var moduleId = $stateParams.moduleId || $window.localStorage.getItem('moduleSelectedId');
                                    if (moduleId) {
                                        $scope.modules.forEach(function (module) {
                                            if (module.id === moduleId) {
                                                $scope.moduleSelectedId = moduleId;
                                            }
                                        });
                                    }
                                    $scope.moduleSelectedId = $scope.moduleSelectedId || $scope.modules[0].id;
                                }
                                moduleDefer.resolve();
                                changeUrlByModuleId($scope.moduleSelectedId);
                            },
                            change: function () {
                                $scope.changeSelectedModule();
                                changeUrlByModuleId($scope.moduleSelectedId);
                                cleanUpGlobalSearch();
                            },
                            disabled: $scope.configuration.module.disabled
                        };

                        $scope.currentItem = {};

                        $scope.addRole = function () {
                            $state.go(adminState + '.aa.role-create', {
                                moduleId: $scope.moduleSelectedId,
                                queryString: $scope.searchText
                            });
                        };

                        $scope.editRole = function (dataItem) {
                            $state.go(adminState + '.aa.role-manage', {
                                moduleId: $scope.moduleSelectedId,
                                roleId: dataItem.id,
                                queryString: $scope.searchText
                            });
                        };

                        $scope.delete = function (item) {
                            $scope.currentItem = {name: item.name, uid: item.uid};

                            // set default value
                            $scope.currentItem.isNew = function () {
                                return false;
                            };

                            tipDialogFactory.confirmation({
                                title: 'Delete ' + item.name,
                                messages: ['Are you sure you want to delete this Role?'],
                                actions: [{
                                    label: 'OK',
                                    class: 'btn btn-primary',
                                    action: function (dialogInstance) {
                                        $scope.roleDataSource.remove($scope.roleDataSource.getByUid($scope.currentItem.uid));
                                        $scope.saveChanges();
                                        dialogInstance.dismiss('close');
                                    }
                                },
                                    {
                                        label: 'Cancel',
                                        class: 'btn btn-secondary',
                                        action: function (dialogInstance) {
                                            dialogInstance.dismiss('close');
                                        }
                                    }]
                            });
                        };

                        $scope.saveChanges = function () {
                            if ($scope.roleDataSource.hasChanges()) {
                                $q.all([$scope.roleDataSource.sync()]).then(function () {
                                    return tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
                                });
                            }
                        };

                        $q.all([moduleDefer.promise]).then(function () {
                            if ($scope.modules.length) {
                                var moduleId = $stateParams.moduleId || $window.localStorage.getItem('moduleSelectedId');
                                if (moduleId) {
                                    $scope.modules.forEach(function (module) {
                                        if (module.id === moduleId) {
                                            $scope.moduleSelectedId = moduleId;
                                        }
                                    });
                                }
                                $scope.moduleSelectedId = $scope.moduleSelectedId || $scope.modules[0].id;
                            }

                            if ($stateParams.queryString) {
                                $scope.searchText = decodeURIComponent($stateParams.queryString);
                                $scope.search();
                            } else {
                                $scope.changeSelectedModule();
                            }
                        });

                        function cleanUpGlobalSearch() {
                            tipGridCollection.get('f85f6594-fb6a-4b7f-a9c8-0194b4c20e48').options.clearGridSearchBox();
                        }

                        function changeUrlByModuleId(moduleId) {
                            $state.transitionTo(adminState + '.aa.role-search', {
                                    state: adminState + '.aa.role-search',
                                    moduleId: moduleId
                                }, {
                                    location: true,
                                    inherit: true,
                                    relative: $state.$current,
                                    notify: false
                                }
                            );
                        }
                    }]
            };
        }]);
})();
