(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group')
        .directive('tipAaGroupSearch', [function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/group/group/group.html',
                scope: {
                    configuration: '=?'
                },
                controller: ['$scope', '$q', '$state', '$stateParams', '$window', 'commonConfig', 'tip.portal.components.aa.end-point.end-point-service',
                    'tipNotification', 'tipDialogFactory', 'portalConfig', 'tipGridCollection', 'portalNavigation', 'tipSecurity',
                    function ($scope, $q, $state, $stateParams, $window, commonConfig, apiService,
                              tipNotification, tipDialogFactory, portalConfig, tipGridCollection, portalNavigation, tipSecurity) {
                        var self = this;
                        self.$onInit = init;
                        $scope.presets = [];
                        $scope.userGroupManagmentId = 'manageGroupListOfGroupsId';
                        var adminState = portalConfig.getCurrentModuleAdminState();
                        var createGroupAvailable = portalNavigation.getScreenOptionBySref(adminState + '.aa.group-search', 'createGroupBtnAvailable', true);

                        if (!tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.MANAGE_GROUP)){
                            createGroupAvailable = false;
                        }

                        var configuration = {
                            module: {
                                disabled: false
                            },
                            search: {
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
                        };
                        // in dataSource `parameterMap` method expression in field will be expanded into Filter request
                        // `%operator%` will be replaced by odata method or comparison
                        // `name|` will be separated and used as real name of column
                        var fields = {
                            clientName: {
                                odata: 'x/name|clients/any(x: %operator%)',
                                excel: 'clients[0].name'
                            },
                            users: {
                                odata: 'users',
                                excel: 'users.length'
                            }
                        };
                        // ### AuthStatements
                        // description for datasource
                        var userGroupManagmentDataSource = {
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    // request only userStatus column for user because we need only count users
                                    // and only client name if available
                                    // this small optimization significantly reduce response size
                                    url: function () {
                                        return apiService.groups.get + '?$expand=users($select=userStatus),clients($select=name)';
                                    }
                                },
                                destroy: {
                                    url: function (options) {
                                        return apiService.groups.get + '(' + options.id + ')';
                                    }
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'destroy') {
                                        return commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                                    } else {
                                        var specialFilters = [];

                                        specialOperator(options.filter.filters, specialFilters);

                                        var result = commonConfig.fixODataV4FilterParameterMap(options, type);

                                        if (specialFilters.length > 0) {
                                            result.$filter = result.$filter ? result.$filter + ' and (' + specialFilters.join(' or ') + ')' : '';
                                        }
                                        return result;
                                    }
                                }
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
                        };

                        // operators for filtering by child property
                        var F_OPERATORS = {
                            isnotempty: function (columnName) {
                                return 'length(' + columnName + ') gt 0';
                            },
                            startswith: function (columnName, value) {
                                return 'startswith(' + columnName + ', \'' + value + '\')';
                            },
                            endswith: function (columnName, value) {
                                return 'endswith(' + columnName + ', \'' + value + '\')';
                            },
                            contains: function (columnName, v) {
                                return 'contains(' + columnName + ', \'' + v + '\')';
                            },
                            doesnotcontain: function (columnName, v) {
                                return 'not contains(' + columnName + ', \'' + v + '\')';
                            },
                            eq: function (columnName, value) {
                                return '(' + columnName + ' eq \'' + value + '\')';
                            }
                        };

                        self.modulesDefer = $q.defer();
                        self.groupsDefer = $q.defer();

                        $scope.configuration = angular.merge(configuration, $scope.configuration);
                        $scope.editGroup = editGroup;
                        $scope.saveChanges = saveChanges; // update exists or add new group
                        $scope.selectedModuleChange = selectedModuleChange;
                        $scope.searchTextChange = searchTextChange;
                        $scope.openDeleteWindow = openDeleteWindow; // open confirmation window
                        $scope.showGlobal = function () {
                            $scope.showGlobalFlag = !$scope.showGlobalFlag;
                            $window.localStorage.setItem('showGlobalFlag', $scope.showGlobalFlag);
                            $scope.selectedModuleChange();
                        };
                        // ##### CONFIGURATIONS #####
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
                                $scope.selectedModuleChange();
                                self.modulesDefer.resolve();
                            },
                            change: function () {
                                $scope.selectedModuleChange();
                            },
                            disabled: $scope.configuration.module.disabled
                        };

                        $scope.userGroupManagmentDataSource = new kendo.data.DataSource(userGroupManagmentDataSource);
                        var tipToolbarFullSearch = {
                            initialSearchText: $stateParams.queryString,
                            initDefer: $q.defer(),
                            getSearchText: function() {},
                            filter: function() {}
                        };
                        $scope.userGroupManagmentOptions = {
                            autoBind: false,
                            scrollable: true,
                            groupable: false,
                            filterable: {
                                extra: false,
                                operators: {
                                    string: {
                                        eq: 'Equal to',
                                        isnotempty: 'Not empty',
                                        startswith: 'Starts with',
                                        contains: 'Contains',
                                        doesnotcontain: 'Doesn\'t contain',
                                        endswith: 'Ends with'
                                    }
                                }
                            },
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: false,
                                checkAll: false,
                                columnManager: false,
                                presetsManager: false,
                                refresh: false,
                                customActions: createGroupAvailable ? [
                                    {
                                        title: 'Add Group',
                                        iconClass: 'glyphish-plus-circle',
                                        callback: function () {
                                            if ($scope.moduleSelectedId) {
                                                $window.localStorage.setItem('moduleSelectedId', $scope.moduleSelectedId);
                                                $state.go(adminState + '.aa.group-create', {
                                                    moduleId: $scope.moduleSelectedId,
                                                    queryString: tipToolbarFullSearch.getSearchText()
                                                });
                                            }
                                        }
                                    }
                                ] : undefined
                            },
                            export: {
                                defaults: {
                                    excel: false,
                                    pdf: false
                                },
                                custom: [{
                                    title: 'Export to Excel',
                                    callbackFunction: function () {
                                        var grid = tipGridCollection.get($scope.userGroupManagmentId);
                                        grid.bind("excelExport", function(e) {
                                            e.workbook.sheets[0].rows.forEach(function(row){
                                                if (row.type === 'data') {
                                                    for (var i = 0; i < row.cells.length; i++) {
                                                        if (typeof row.cells[i].value === "string") {
                                                            if (row.cells[i].value.startsWith('=') || row.cells[i].value.startsWith('-') ||
                                                                row.cells[i].value.startsWith('+') || row.cells[i].value.startsWith('@')) {
                                                                row.cells[i].value = '\'' + row.cells[i].value;
                                                            }
                                                        }
                                                    }
                                                }
                                            });
                                          });
                                        toggleColumnsField(true);
                                        grid.saveAsExcel();
                                    }
                                }]
                            },
                            excel: {
                                filterable: true,
                                allPages: true
                            },
                            excelExport: function () {
                                toggleColumnsField();
                            },
                            actions: [
                                {
                                    title: 'Edit',
                                    icon: '<i class="glyphish-pencil action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        $scope.editGroup(dataItem);
                                    }
                                }, {
                                    title: 'Delete',
                                    icon: '<i class="glyphish-trash action-icon blue-grey icon-sm"></i>',
                                    callback: function (dataItem) {
                                        $scope.openDeleteWindow(dataItem);
                                    }
                                }
                            ],
                            columns: [
                                {tipAction: true},
                                {
                                    field: 'name',
                                    title: 'Group Name',
                                    template: '<a href="" ng-click="executors.name(dataItem)" ng-bind="dataItem.name" ng-class="\'tipui-anchor\'">#=name#</a>',
                                    executor: function (dataItem) {
                                        $scope.editGroup(dataItem);
                                    },
                                    fullSearch: true,
                                    sortable: false,
                                    filterable: false,
                                    width: 400
                                }, {
                                    field: 'users',
                                    title: 'Users',
                                    sortable: false,
                                    filterable: false,
                                    template: '#=users.length#',
                                    width: 100
                                },
                                {
                                    title: 'Client Name',
                                    field: fields.clientName.odata,
                                    sortable: false,
                                    width: 200,
                                    filterable: true,
                                    template: function (group) {
                                        if (group.clients.length) {
                                            return _.escape(group.clients[0].name);
                                        }
                                        return '';
                                    }
                                }
                            ],
                            tipToolbarFullSearch: tipToolbarFullSearch
                        };

                        function init() {
                            var showGlobalFlag = JSON.parse($window.localStorage.getItem('showGlobalFlag'));
                            $scope.showGlobalFlag = showGlobalFlag === null ? true : showGlobalFlag;

                            // check parameters
                            if ($stateParams.state !== 'new' && $stateParams.state !== 'manage') {
                                $state.go(adminState + '.aa.group-search', {state: adminState + '.aa.group-create'});
                            }
                        }

                        function editGroup(group) {
                            $state.go(adminState + '.aa.group-manage', {
                                moduleId: $scope.moduleSelectedId,
                                groupId: group.id,
                                queryString: tipToolbarFullSearch.getSearchText()
                            });
                        }

                        function saveChanges() {
                            if ($scope.userGroupManagmentDataSource.hasChanges()) {
                                $q.all([$scope.userGroupManagmentDataSource.sync()]).then(function () {
                                    return tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
                                });
                            }
                        }

                        function toString(string) {
                            return {
                                toString: (function (value) {
                                    return function () {
                                        return value;
                                    };
                                })(string)
                            };
                        }

                        function selectedModuleChange() {
                            if ($scope.moduleSelectedId) {
                                $window.localStorage.setItem('moduleSelectedId', $scope.moduleSelectedId);
                                $state.transitionTo(adminState + '.aa.group-search',
                                    {
                                        moduleId: $scope.moduleSelectedId,
                                        queryString: $stateParams.queryString || tipToolbarFullSearch.getSearchText()
                                    },
                                    {
                                        location: true,
                                        inherit: true,
                                        relative: $state.$current,
                                        notify: false
                                    }
                                );

                                // get all groups
                                $scope.searchText = '';
                                $q.all([self.modulesDefer.promise,  tipToolbarFullSearch.initDefer.promise]).then(function () {
                                    var filter = $scope.showGlobalFlag ? [{
                                        logic: 'or',
                                        filters: [{
                                            logic: 'and',
                                            filters: [{
                                                field: 'moduleId',
                                                operator: 'eq',
                                                value: $scope.moduleSelectedId
                                            }, {
                                                field: 'clients/any()',
                                                operator: 'eq',
                                                value: toString('false')
                                            }]
                                        }, {
                                            filters: [{
                                                logic: 'and',
                                                filters: [{
                                                    field: 'moduleId',
                                                    operator: 'eq',
                                                    value: null
                                                }, {
                                                    field: 'clients/any()',
                                                    operator: 'eq',
                                                    value: toString('true')
                                                }]
                                            }]
                                        }, {
                                            logic: 'and',
                                            filters: [{
                                                field: 'moduleId',
                                                operator: 'eq',
                                                value: $scope.moduleSelectedId
                                            }, {
                                                field: 'clients/any()',
                                                operator: 'eq',
                                                value: toString('true')
                                            }]
                                        }]
                                    }] : [{
                                        logic: 'and',
                                        filters: [{
                                            field: 'moduleId',
                                            operator: 'eq',
                                            value: $scope.moduleSelectedId
                                        }, {
                                            field: 'clients/any()',
                                            operator: 'eq',
                                            value: toString('false')
                                        }]
                                    }];

                                    tipToolbarFullSearch.getSearchText()
                                        ? tipToolbarFullSearch.filter()
                                        : $scope.userGroupManagmentDataSource.filter(filter);
                                });
                            }
                        }

                        function searchTextChange(searchText) {
                            $scope.searchText = searchText;
                            $q.all([self.modulesDefer.promise]).then(function () {
                                $scope.userGroupManagmentDataSource.filter([{
                                    logic: 'or',
                                    filters: [{
                                        logic: 'and',
                                        filters: [
                                            {field: 'moduleId', operator: 'eq', value: $scope.moduleSelectedId},
                                            {field: 'name', operator: 'contains', value: $scope.searchText},
                                            {field: 'clients/any()', operator: 'eq', value: toString('false')}
                                        ]
                                    }, {
                                        logic: 'and',
                                        filters: [
                                            {field: 'moduleId', operator: 'eq', value: null},
                                            {field: 'name', operator: 'contains', value: $scope.searchText},
                                            {field: 'clients/any()', operator: 'eq', value: toString('true')}
                                        ]
                                    }, {
                                        logic: 'and',
                                        filters: [
                                            {field: 'moduleId', operator: 'eq', value: $scope.moduleSelectedId},
                                            {field: 'name', operator: 'contains', value: $scope.searchText},
                                            {field: 'clients/any()', operator: 'eq', value: toString('true')}
                                        ]
                                    }]
                                }]);

                                $state.transitionTo(adminState + '.aa.group-search',
                                    {
                                        moduleId: $scope.moduleSelectedId,
                                        searchText: $scope.searchText
                                    },
                                    {
                                        location: true,
                                        inherit: true,
                                        relative: $state.$current,
                                        notify: false
                                    }
                                );
                            });
                        }

                        function openDeleteWindow(group) {
                            tipDialogFactory.confirmation({
                                title: 'Delete ' + group.name,
                                messages: ['Are you sure you want to delete this Group?'],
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

                                        $scope.userGroupManagmentDataSource.remove(group);
                                        $scope.saveChanges();
                                    }
                                }]
                            });
                        }

                        function specialOperator(filters, specialFilters) {
                            _.remove(filters, function (item) {
                                var name, expression;
                                if (item.filters) {
                                    specialOperator(item.filters, specialFilters);
                                    return false;
                                } else {
                                    // field for filtering can contains complex expression for o-data
                                    // (check configuration for grid `userGroupManagmentOptions` and column Client Name)
                                    if (_.isNull(item.field.match(/^[\d\w_\-]+$/))) {
                                        name = item.field.split('|')[0];
                                        expression = item.field.split('|')[1];
                                        if (!expression) {
                                            return false;
                                        }
                                        if (_.isFunction(F_OPERATORS[item.operator])) {
                                            specialFilters.push(expression.replace('%operator%', F_OPERATORS[item.operator].call(null, name, item.value)));
                                            return true;
                                        }
                                    }
                                }
                            });
                        }

                        function toggleColumnsField(isExcelExport) {
                            var grid = tipGridCollection.get($scope.userGroupManagmentId);
                            var clientNameColumn = _.find(grid.columns, findClientNameColumn);
                            clientNameColumn.field = isExcelExport ? fields.clientName.excel : fields.clientName.odata;
                            var usersColumn = _.find(grid.columns, findUsersColumn);
                            usersColumn.field = isExcelExport ? fields.users.excel : fields.users.odata;

                            function findClientNameColumn(column) {
                                return column.title === 'Client Name';
                            }

                            function findUsersColumn(column) {
                                return column.title === 'Users';
                            }
                        }

                        function cleanUpGlobalSearch() {
                            tipGridCollection.get('manageGroupListOfGroupsId').options.clearGridSearchBox();
                        }
                    }]
            };
        }]);
})();
