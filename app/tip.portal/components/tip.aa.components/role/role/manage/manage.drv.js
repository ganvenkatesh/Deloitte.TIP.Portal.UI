(function () {
    'use strict';

    angular.module('tip.portal.components.aa.role')
        .directive('tipAaRoleManage', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/role/role/manage/manage.html',
                scope: {},
                controller: [
                    '$scope',
                    '$q',
                    '$state',
                    '$stateParams',
                    '$timeout',
                    'commonConfig',
                    'tipDialogFactory',
                    'tipNotification',
                    'tip.portal.components.aa.api.httpService',
                    'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.aa.handler.errorService',
                    'tip.portal.components.aa.api.role-service',
                    'tip.portal.components.aa.restrictions-manage.api',
                    'portalConfig',
                    'User',
                    'tip.portal.components.aa.role.rm-groups',
                    'tip.portal.components.aa.role.rm-users',
                    'tip.portal.components.aa.service.dirty-checking',
                    'tipLoader',
                    function ($scope, $q, $state, $stateParams, $timeout, commonConfig, tipDialogFactory,
                              tipNotification, httpService, apiService, errorService,
                              roleService, restrictionsManager, portalConfig, UserProfile, RMGroups, RMUsers, dirtyChecking, tipLoader) {

                        tipLoader.start();
                        var adminState = portalConfig.getCurrentModuleAdminState();
                        var permissions,
                            selectedPermissions,
                            permissionDefer = $q.defer(),
                            roleDefer = $q.defer();

                        $scope.groupedPermissions = [];

                        var userStatusDescriptions = [{
                            value: 'Enabled',
                            text: 'Enabled'
                        }, {
                            value: 'Disabled',
                            text: 'Disabled'
                        }];

                        var DELOITTE_USER = 1,
                            NON_DELOITTE_USER = 2,
                            SERVICE_USER = 3;

                        var userAccountTypes = [{
                            value: 0,
                            text: 'Undefined'
                        }, {
                            value: DELOITTE_USER,
                            text: 'Deloitte'
                        }, {
                            value: NON_DELOITTE_USER,
                            text: 'Non-Deloitte'
                        }, {
                            value: SERVICE_USER,
                            text: 'Service'
                        }];

                        $scope.modules = [];

                        if (UserProfile.profile) {
                            $scope.modules = UserProfile.profile.modules;
                        } else {
                            UserProfile.getProfile().then(function (result) {
                                $scope.modules = result.modules;
                            }).catch(function (e) {
                                errorService.handle(e);
                            });
                        }

                        $scope.isRoleAvailableForNDU = false;
                        $scope.isInherited = {
                            global: false,
                            module: false
                        };
                        $scope.isCreate = !$stateParams.roleId;
                        $scope.groupsChange = false;
                        $scope.manageRoleValidation = {}
                        $scope.availableToExternalUsersIssue = {value: false, text: '', timeout: 6000};

                        $scope.isRoleNameChanged = false;
                        $scope.isGroupsActivated = false;
                        $scope.isUsersActivated = false;
                        var initialRoleName = '';
                        $scope.role = {};

                        $scope.roleNameChanged = function () {
                            $scope.isRoleNameChanged = $scope.role.name !== initialRoleName;
                        };

                        $scope.isGlobalGroup = function (group) {
                            return !group.moduleId;
                        };

                        $scope.isModularGroup = function (group) {
                            return !!group.moduleId;
                        };

                        $scope.isGlobalNonClientGroup = function (group) {
                            return $scope.isGlobalGroup(group) && group.clients.length === 0;
                        };

                        $scope.isModularClientGroup = function (group) {
                            return $scope.isModularGroup(group) && group.clients.length > 0;
                        };

                        $scope.activateTabContent = function (index) {
                            if (index === 1) {
                                $scope.isGroupsActivated = true;
                            } else if (index === 2) {
                                $scope.isUsersActivated = true;
                            }
                        };

                        function init() {
                            permissions = $scope.permissionsDataSource.data().sort(function (a, b) {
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

                            $scope.role = $scope.roleDataSource.data()[0];
                            initialRoleName = $scope.role.name;
                            $scope.initAvailabilityForNDU();
                            generateTreeViewData(permissions, $scope);
                            if (!$scope.isCreate) {
                                initAuthStatementGrids();
                            }
                            tipLoader.stop();
                        }

                        function generateTreeViewData(permissions, $scope) {
                            _.chain(permissions).groupBy('tipResourceTypeId').each(function (p1, p2, p3) {
                                $scope.groupedPermissions.push({
                                    _item: p2,
                                    text: p1[0].tipResourceType.name,
                                    items: p1.map(function (item) {
                                        if ($scope.role && $scope.role.permissions && $scope.role.permissions.some(function (permission) {
                                                return permission.id === item.id;
                                            })) {
                                            return {
                                                text: (item.name ? item.name : item.tipAction.name) + (item.isShared ? ' (Shared)' : ''),
                                                checked: true,
                                                _item: item
                                            };
                                        }

                                        return {
                                            text: (item.name ? item.name : item.tipAction.name) + (item.isShared ? ' (Shared)' : ''),
                                            _item: item
                                        };
                                    })
                                });
                            }).value();

                            $scope.treeviewOptions = {
                                checkboxes: {
                                    checkChildren: true
                                },
                                dataSource: new kendo.data.HierarchicalDataSource({
                                    data: $scope.groupedPermissions
                                }),
                                loadOnDemand: false
                            };
                        }

                        function collectAndValidatePermissions() {
                            var data = $scope.treeviewOptions.dataSource.data();

                            data.forEach(function (parent) {
                                parent.items.forEach(function (item) {
                                    if (item.checked) {
                                        selectedPermissions.push(item._item);
                                    }
                                });
                            });

                            return selectedPermissions.length;
                        }

                        function initAuthStatementGrids() {
                            $scope.groupsDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                transport: {
                                    read: {
                                        url: function () {
                                            return apiService.roles.get + '(' + $scope.role.id + ')/authStatements?$expand=tipGroup($expand=childs,clients),tipSecurableSet($expand=items)';
                                        }
                                    },
                                    create: {
                                        url: apiService.authstatements.post,
                                        type: 'POST'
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
                                            return json;
                                        } else if (type === 'update' || type === 'create') {
                                            if (options.tipGroupId && !!!options.id) {
                                                delete options.tipGroup;
                                            }
                                            if (type === 'create') {
                                                delete options.id;
                                            }
                                            return JSON.stringify(options);
                                        } else {
                                            return JSON.stringify(options);
                                        }
                                    }
                                },
                                filter: {
                                    logic: 'and',
                                    filters: [
                                        {
                                            field: "tipGroupId",
                                            operator: "ne",
                                            value: null
                                        }
                                    ]
                                },
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                schema: {
                                    model: {
                                        id: 'id',
                                        fields: {
                                            GName: {
                                                from: 'tipGroup.name'
                                            },
                                            GClient: {
                                                from: 'tipGroup.clients'
                                            },
                                            GModule: {
                                                from: 'tipGroup.moduleId'
                                            },
                                            tipGroup: {
                                                defaultValue: {}
                                            }
                                        }
                                    },
                                    total: function (response) {
                                        return response['@odata.count'];
                                    }
                                },
                                pageSize: 10,
                                serverPaging: true,
                                serverFiltering: true,
                                serverSorting: true
                            });

                            $scope.groupsOptions = {
                                scrollable: true,
                                groupable: false,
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
                                    exportManager: false,
                                    refresh: false,
                                    customActions: [
                                        {
                                            title: 'Add Module Group',
                                            iconClass: 'glyphish-plus-circle',
                                            callback: function () {
                                                $scope.addGroupPopup('modular');
                                            }
                                        },
                                        {
                                            title: 'Add Global Group',
                                            isHidden: $scope.isRoleAvailableForNDU === false,
                                            iconClass: 'glyphish-plus-rounded-square',
                                            callback: function () {
                                                $scope.addGroupPopup('global');
                                            }
                                        }
                                    ]
                                },
                                export: {
                                    defaults: {
                                        excel: false,
                                        pdf: false
                                    }
                                },
                                actions: [{
                                    title: 'Remove',
                                    icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        $scope.removeGroup(dataItem);
                                    }
                                }, {
                                    title: 'Manage Restrictions',
                                    icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        $scope.editGroupPopup(dataItem);
                                    }
                                }],
                                columns: [{
                                    tipAction: true,
                                    width: 65
                                }, {
                                    field: 'GName',
                                    title: 'Group',
                                    groupable: false,
                                    sortable: false,
                                    fullSearch: true,
                                    filterable: {
                                        extra: false,
                                        operators: {
                                            string: {
                                                eq: "Is equal to",
                                                neq: "Is not equal to",
                                                startswith: "Starts with",
                                                contains: "Contains",
                                                doesnotcontain: "Does not contain",
                                                endswith: "Ends with",
                                                isnull: "Is null",
                                                isnotnull: "Is not null",
                                                isempty: "Is empty",
                                                isnotempty: "Is not empty"
                                            }
                                        }
                                    },
                                    width: 250
                                }, {
                                    field: 'GClient',
                                    title: 'Client',
                                    groupable: false,
                                    sortable: false,
                                    fullSearch: true,
                                    filterable: {
                                        extra: false,
                                        operators: {
                                            string: {
                                                contains: 'Contains',
                                                eq: 'Is equal to',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    },
                                    template: function (dataItem) {
                                        return _.escape(dataItem.tipGroup.clients) && _.escape(dataItem.tipGroup.clients[0]) && _.escape(dataItem.tipGroup.clients[0].name) || '';
                                    },
                                    width: 250
                                }, {
                                    field: 'GModule',
                                    title: 'Module',
                                    groupable: false,
                                    sortable: false,
                                    fullSearch: false,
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
                                    template: function (dataItem) {
                                        var groupModule = dataItem.tipGroup.moduleId ? _.find($scope.modules, function (module) {
                                            return module.id === dataItem.tipGroup.moduleId;
                                        }) : null;
                                        return groupModule && groupModule.name || '';
                                    },
                                    width: 250
                                }, {
                                    title: 'Child Groups (not searchable)',
                                    groupable: false,
                                    sortable: false,
                                    filterable: false,
                                    template: function (dataItem) {
                                        if (dataItem.tipGroup.childs && dataItem.tipGroup.childs.length) {
                                            var childs = dataItem.tipGroup.childs.filter(function (item) {
                                                return item.name;
                                            }).sort().map(function (item) {
                                                return '<span class="tip-tag tag-disabled" title="' + item.name + '">' + item.name + '</span>';
                                            });

                                            return '<div class="block-permissions">' + childs.join('') + '</div>';
                                        }
                                        else {
                                            return '';
                                        }
                                    }
                                }]
                            };

                            $scope.usersDataSource = new kendo.data.DataSource({
                                type: 'odata-v4',
                                transport: {
                                    read: {
                                        url: function () {
                                            return apiService.roles.get + '(' + $scope.role.id + ')/authStatements?$expand=tipUser,tipSecurableSet($expand=items)';
                                        }
                                    },
                                    create: {
                                        url: apiService.authstatements.post,
                                        type: 'POST'
                                    },
                                    parameterMap: function (options, type) {
                                        if (type === 'read') {
                                            var json = commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                            if (json.$filter && json.$filter.indexOf('tipGroup/clients') > -1) {
                                                var strings = json.$filter.split('contains(tipGroup/clients'),
                                                    filter = strings[0];
                                                for (var i = 1; i < strings.length; i++) {
                                                    filter += 'tipGroup/clients/any(client: contains(client/name' +
                                                        strings[i].slice(0, strings[i].indexOf(')')) +
                                                        ')' +
                                                        strings[i].slice(strings[i].indexOf(')'));
                                                }
                                                json.$filter = filter;
                                            }
                                            return json;
                                        } else if (type === 'update' || type === 'create') {
                                            if (options.tipGroupId && !!!options.id) {
                                                delete options.tipGroup;
                                            }
                                            if (type === 'create') {
                                                delete options.id;
                                            }
                                            return JSON.stringify(options);
                                        } else {
                                            return JSON.stringify(options);
                                        }
                                    }
                                },
                                filter: {
                                    logic: 'and',
                                    filters: [
                                        {
                                            field: "tipUserId",
                                            operator: "ne",
                                            value: null
                                        }
                                    ]
                                },
                                error: function (e) {
                                    errorService.handle(e);
                                },
                                schema: {
                                    model: {
                                        id: 'id',
                                        fields: {
                                            lastName: {
                                                from: 'tipUser.lastName'
                                            },
                                            firstName: {
                                                from: 'tipUser.firstName'
                                            },
                                            email: {
                                                from: 'tipUser.email'
                                            },
                                            accountType: {
                                                from: 'tipUser.accountType'
                                            },
                                            userStatusDescription: {
                                                from: 'tipUser.userStatusDescription'
                                            },
                                            tipUser: {
                                                defaultValue: {}
                                            }
                                        }
                                    },
                                    total: function (response) {
                                        return response['@odata.count'];
                                    }
                                },
                                pageSize: 10,
                                serverPaging: true,
                                serverFiltering: true,
                                serverSorting: true
                            });

                            $scope.usersOptions = {
                                scrollable: true,
                                groupable: false,
                                noRecords: {
                                    template: 'No data available.'
                                },
                                filterable: {
                                    extra: false,
                                    operators: {
                                        string: {
                                            eq: 'Equal to',
                                            startswith: 'Starts with',
                                            contains: 'Contains',
                                            doesnotcontain: 'Does not contain',
                                            endswith: 'Ends with',
                                            neq: 'Not equal to'
                                        }
                                    }
                                },
                                pageable: {
                                    pageSizes: [10, 15, 20],
                                    pageSize: 10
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
                                            title: 'Add user',
                                            iconClass: 'glyphish-plus-circle',
                                            callback: function () {
                                                $scope.assignUser();
                                            }
                                        }
                                    ]
                                },
                                actions: [
                                    {
                                        title: 'Manage Restrictions',
                                        icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                        callback: function (dataItem) {
                                            $scope.editUser(dataItem);
                                        }
                                    }, {
                                        title: 'Revoke the role from user',
                                        icon: '<i class="glyphish-user-disable action-icon blue-grey icon-sm"></i>',
                                        callback: $scope.revokeRule
                                    }
                                ],
                                columns: [{
                                    tipAction: true,
                                    width: 65
                                }, {
                                    field: 'lastName',
                                    title: 'Last Name',
                                    groupable: false,
                                    sortable: false,
                                    width: 250,
                                    fullSearch: true
                                }, {
                                    field: 'firstName',
                                    title: 'First Name',
                                    groupable: false,
                                    sortable: false,
                                    width: 250,
                                    fullSearch: true
                                }, {
                                    field: 'email',
                                    title: 'Email',
                                    groupable: false,
                                    sortable: false,
                                    width: 250,
                                    fullSearch: true
                                }, {
                                    field: 'accountType',
                                    title: 'User Type',
                                    groupable: false,
                                    values: userAccountTypes,
                                    filterable: false,
                                    sortable: false,
                                    width: 250
                                }, {
                                    field: 'userStatusDescription',
                                    title: 'Status',
                                    groupable: false,
                                    values: userStatusDescriptions,
                                    filterable: false,
                                    sortable: false
                                }]
                            };
                        }

                        $scope.presets = [];

                        $scope.currentItemdirty = false;
                        $scope.treeviewOptions = {};

                        ////////////////////////////// Available for External Users ///////////////////
                        // logic partially commented for PBI https://dtstac.visualstudio.com/PlatformCommon/_workitems/edit/88843

                        $scope.showAvailabilityForNDU = false;

                        $scope.initAvailabilityForNDU = function () {
                            if ($scope.isCreate) {
                                $scope.showAvailabilityForNDU = false;
                            } else {
                                $scope.showAvailabilityForNDU = !$scope.getAvailability4NDU(); // if Value true, we must hide control in edit mode
                            }
                        };

                        $scope.canBeSetAvailability = function () {
                            if ($scope.isCreate) {
                                return $scope.showAvailabilityForNDU;
                            }

                            return false;
                        };

                        $scope.setAvailability4NDU = function ($event, value) {
                            if ($scope.canBeSetAvailability()) {
                                var result = false;
                                if ($scope.getAvailability4NDU() === true && value === false) {
                                    var role = $scope.roleDataSource.data()[0];

                                    var hasGroups = _.filter(role.authStatements, function (item) {
                                        return !!item.tipGroupId;
                                    }).length > 0;
                                    var hasUsers = _.filter(role.authStatements, function (item) {
                                        return !!item.tipUserId && item.tipUser.accountType === NON_DELOITTE_USER;
                                    }).length > 0;

                                    if (hasGroups && hasUsers) {
                                        $scope.availableToExternalUsersIssue.text = 'Please remove all group assignments and all Non-Deloitte users in order to change parameter to No';
                                    } else if (hasUsers) {
                                        $scope.availableToExternalUsersIssue.text = 'Please remove all Non-Deloitte user assignments in order to change parameter to No';
                                    } else {
                                        $scope.availableToExternalUsersIssue.text = 'Please remove all group assignments in order to change parameter to No';
                                    }
                                    if (hasUsers || hasGroups) {
                                        $scope.availableToExternalUsersIssue.value = true;
                                        $timeout(function () {
                                            $scope.availableToExternalUsersIssue.value = false;
                                        }, $scope.availableToExternalUsersIssue.timeout);
                                        $event.preventDefault();
                                        result = true;
                                    }
                                }

                                if (!result) {
                                    var r = $scope.roleDataSource.get($scope.role.id);
                                    r.set('availableToExternalUsers', !!value);
                                    $scope.role.availableToExternalUsers = !!value;
                                    !$scope.currentItemdirty && ($scope.currentItemdirty = true);
                                }
                            } else {
                                $event.preventDefault();
                            }
                        };

                        $scope.getAvailability4NDU = function () {
                            if ($scope.role.hasOwnProperty('availableToExternalUsers')) {
                                return !!$scope.role.availableToExternalUsers;
                            } else {
                                return true;
                            }
                        };
                        ////////////////////////////////////////////////////////////////////////////////

                        $scope.addGroupPopup = function (groupType) {
                            var role = $scope.roleDataSource.data()[0];

                            var modal = restrictionsManager(RMGroups).add(role.module, {
                                id: role.id,
                                name: role.name,
                                authStatements: []
                            }, groupType, function (group) {
                                if (!group) {
                                    return false;
                                }

                                var newGroup = group.authStatements[0];
                                delete newGroup.tipGroup;
                                newGroup.tipRoleId = role.id;

                                return httpService.post(apiService.authstatements.post, newGroup);
                            });

                            modal.opened.then(function () {

                            });
                            modal.result.then(function (group) {
                                if (!group) {
                                    return;
                                }
                                $scope.groupsDataSource.read();
                            });
                        };

                        $scope.editGroupPopup = function (group) {
                            var role = $scope.roleDataSource.data()[0];
                            var modal = restrictionsManager(RMGroups).edit(role.module, {
                                id: role.id,
                                name: role.name,
                                authStatements: [group]
                            }, group.tipGroupId, function (group) {
                                if (!group) {
                                    return false;
                                }

                                var newGroup = {
                                    id: group.authStatements[0].id,
                                    tipGroupId: group.authStatements[0].tipGroupId,
                                    tipModuleId: group.authStatements[0].tipModuleId,
                                    tipRoleId: group.authStatements[0].tipRoleId,
                                    tipSecurableSet: group.authStatements[0].tipSecurableSet
                                };

                                return httpService.put(apiService.authstatements.put + "(" + newGroup.id + ")", newGroup);
                            });
                            modal.opened.then(function () {

                            });
                            modal.result.then(function (group) {
                                if (!group) {
                                    return;
                                }
                                $scope.groupsDataSource.read();
                            });
                        };

                        $scope.assignUser = function () {
                            var role = $scope.roleDataSource.data()[0];
                            var modal = restrictionsManager(RMUsers).add(role.module, {
                                name: role.name,
                                authStatements: []
                            }, function (user) {
                                if (!user) {
                                    return false;
                                }

                                var newUser = user.authStatements[0];
                                delete newUser.tipUser;
                                newUser.tipRoleId = role.id;

                                return httpService.post(apiService.authstatements.post, newUser);
                            });
                            modal.opened.then(function () {

                            });
                            modal.result.then(function (user) {
                                if (!user) {
                                    return;
                                }
                                $scope.usersDataSource.read();
                            });
                        };

                        $scope.editUser = function (user) {
                            var role = $scope.roleDataSource.data()[0];
                            var modal = restrictionsManager(RMUsers).edit(role.module, {
                                name: role.name,
                                authStatements: [user]
                            }, user.tipUserId, function (user) {
                                if (!user) {
                                    return false;
                                }

                                var newUser = {
                                    id: user.authStatements[0].id,
                                    tipUserId: user.authStatements[0].tipUserId,
                                    tipModuleId: user.authStatements[0].tipModuleId,
                                    tipRoleId: user.authStatements[0].tipRoleId,
                                    tipSecurableSet: user.authStatements[0].tipSecurableSet
                                };

                                return httpService.put(apiService.authstatements.put + "(" + newUser.id + ")", newUser);
                            });
                            modal.opened.then(function () {

                            });
                            modal.result.then(function (user) {
                                if (!user) {
                                    return;
                                }
                                $scope.groupsDataSource.read();
                            });
                        };

                        $scope.removeGroup = function (authStatement) {
                            tipDialogFactory.confirmation({
                                title: 'Remove the group ' + authStatement.tipGroup && authStatement.tipGroup.name,
                                messages: ['Are you sure you want remove this group?'],
                                actions: [{
                                    label: 'OK',
                                    class: 'btn btn-primary',
                                    action: function (dialogInstance) {
                                        httpService.delete(apiService.authstatements.delete + '(' + authStatement.id + ')')
                                            .then(function (response) {
                                                dialogInstance.dismiss('close');
                                                $scope.groupsDataSource.read();
                                            }, function (error) {
                                                errorService.handle(error);
                                            });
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

                        $scope.revokeRule = function (authStatement) {
                            tipDialogFactory.confirmation({
                                title: 'Revoke the role from ' + authStatement.tipUser.firstName + ' ' + authStatement.tipUser.lastName,
                                messages: ['Are you sure you want revoke the role from user?'],
                                actions: [{
                                    label: 'OK',
                                    class: 'btn btn-primary',
                                    action: function (dialogInstance) {
                                        httpService.delete(apiService.authstatements.delete + '(' + authStatement.id + ')')
                                            .then(function (response) {
                                                dialogInstance.dismiss('close');
                                                $scope.usersDataSource.read();
                                            }, function (error) {
                                                errorService.handle(error);
                                            });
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

                        $scope.permissionsDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: function () {
                                        return apiService.modules.get + '(' + $stateParams.moduleId + ')/permissions?$expand=tipAction,tipResourceType';
                                    }
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            change: function () {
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

                        function removeProperty(obj, propName) {
                            if (Object.prototype.hasOwnProperty.call(obj, propName)) {
                                delete obj[propName];
                            }
                            angular.forEach(obj, function (item, key) {
                                if (angular.isArray(item) || angular.isObject(item)) {
                                    item = removeProperty(item, propName);
                                }
                            });
                            return obj;
                        }

                        $scope.roleDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: apiService.roles.get + '(' + $stateParams.roleId +
                                    ')?$expand=module,' +
                                    'permissions($expand=tipAction,tipResourceType)'
                                },
                                update: {
                                    url: function (options) {
                                        return apiService.roles.get + '(' + options.id + ')';
                                    },
                                    type: 'PUT'
                                },
                                create: {
                                    url: apiService.roles.get,
                                    type: 'POST'
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'update' || type === 'create') {
                                        delete options.checked;
                                        removeProperty(options, '$$hashKey');

                                        options.permissions.forEach(function (item) {
                                            delete item.checked;
                                            delete item.tipAction;
                                            delete item.tipResourceType;
                                        });
                                        if (type === 'create') {
                                            delete options.id;
                                        }
                                        return JSON.stringify(options);
                                    } else {
                                        return commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                    }
                                }
                            },
                            change: function () {
                                roleDefer.resolve();
                                $scope.isRoleAvailableForNDU = this.data() && this.data().availableToExternalUsers;
                            },
                            error: function (e) {
                                errorService.handle(e);
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            serverFiltering: true
                        });

                        if (!$scope.isCreate) {
                            $scope.roleDataSource.read();
                        } else {
                            httpService.get(apiService.modules.get + '(' + $stateParams.moduleId + ')')
                                .then(function (response) {

                                    $scope.roleDataSource.add({
                                        availableToExternalUsers: $scope.getAvailability4NDU(),
                                        module: {
                                            id: response.id,
                                            name: response.name
                                        },
                                        name: $scope.role.name || '',
                                        permissions: [],
                                        tipModuleId: $stateParams.moduleId
                                    });
                                });
                        }

                        $scope.backToRoles = function () {
                            $state.go(adminState + '.aa.role-search', {
                                queryString: $stateParams.queryString,
                                moduleId: $stateParams.moduleId
                            });
                        };

                        $scope.reloadCurrentRole = function () {
                            tipDialogFactory.confirmation({
                                title: 'Confirmation',
                                messages: ['You have unsaved changes.', 'Please confirm you want to stop editing and lose your changes.'],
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
                                        $scope.currentItemdirty = false;
                                        $scope.isRoleNameChanged = false;
                                        $scope.groupedPermissions = [];
                                        $timeout(function () {
                                            generateTreeViewData(permissions, $scope);
                                        }, 100);
                                        $scope.role.name = initialRoleName;
                                        dialogInstance.dismiss('cancel');
                                    }
                                }]
                            });
                        };

                        $scope.roleCreated = function (role) {
                            $state.go(adminState + '.aa.role-manage', {
                                moduleId: $stateParams.moduleId,
                                roleId: role.id,
                                queryString: $stateParams.queryString
                            });
                        };


                        $scope.saveRole = function () {
                            if ($scope.manageRoleValidation.validate() && !$scope.inProgress) {
                                selectedPermissions = [];
                                var nameDefer = $q.defer();
                                var permissionsValidateDefer = $q.defer();
                                $scope.inProgress = true;

                                // validate role name
                                if ($scope.role.name !== initialRoleName) {
                                    roleService.getByName($scope.role.name, $stateParams.moduleId).then(function (data) {
                                        if (data && data.value && data.value[0] && data.value[0].id && $scope.role.id !== data.value[0].id) {
                                            tipNotification.showToasterMessage('Role name should be unique per module.', 'danger');
                                            nameDefer.reject();
                                        } else {
                                            nameDefer.resolve();
                                        }
                                    });
                                } else {
                                    nameDefer.resolve();
                                }

                                // validate count of permissions
                                if (!collectAndValidatePermissions()) {
                                    tipNotification.showToasterMessage('Role should have at least one permission assigned.', 'danger');
                                    permissionsValidateDefer.reject();
                                } else {
                                    permissionsValidateDefer.resolve();
                                }

                                $q.all([nameDefer.promise, permissionsValidateDefer.promise])
                                    .then(function () {
                                        $scope.role.permissions = selectedPermissions;
                                        $scope.role.dirty = true;

                                        if ($scope.roleDataSource.hasChanges()) {
                                            return $q.all([$scope.roleDataSource.sync()]).then(function () {
                                                tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
                                                $scope.currentItemdirty = false;
                                                $scope.isRoleNameChanged = false;
                                                initialRoleName = $scope.role.name;
                                                return $scope.isCreate && $scope.roleCreated($scope.roleDataSource.data()[0]);
                                            }).catch(function (e) {
                                                errorService.handle(e);
                                            });
                                        }
                                    }).finally(function () {
                                    $scope.inProgress = false;
                                });
                            }
                        };

                        $scope.treeViewCheck = function () {
                            return !$scope.currentItemdirty && ($scope.currentItemdirty = true);
                        };

                        $q.all([permissionDefer.promise, roleDefer.promise]).then(function () {
                            init();
                        });

                        function hasChanges() {
                            return $scope.currentItemdirty || $scope.isRoleNameChanged;
                        }

                        dirtyChecking.bind($scope, hasChanges);
                    }

                ]
            };
        });
})();
