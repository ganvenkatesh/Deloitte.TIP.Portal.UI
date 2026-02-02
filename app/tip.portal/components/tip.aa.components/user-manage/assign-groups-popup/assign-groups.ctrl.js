(function () {
    'use strict';
    angular.module('tip.portal.components.aa.user-manage').controller('tip.portal.components.aa.user-manage.AssignGroupsController', AssignGroupsController);

    AssignGroupsController.$inject = [
        '$scope',
        'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.event-emitter.eventEmitter',
        'tip.portal.components.aa.api.paginalHttpService',
        'tip.portal.components.aa.handler.errorService',
        'commonConfig',
        '$timeout',
        'tipLoader'
    ];

    function AssignGroupsController($scope,
                                    apiService,
                                    eventEmitter,
                                    paginalHttpService,
                                    errorService,
                                    commonConfig,
                                    $timeout,
                                    tipLoader) {
        var modules;
        var clientID, clientName;
        var groupAssignGrid;

        $scope.groupsSelectionIssue = {
            value: false,
            text: '',
            timeout: 5000
        };
        $scope.modulesOptions = {};

        $scope.modulesSelected = {};

        $scope.selectedGroupRows = {};

        var preselectedGroup = {};

        eventEmitter.on($scope, 'assign-groups-popup:open', function () {
            $scope.assignGroupsRunOptions = $scope.assignGroupsRunOptions || {module: true};

            if ($scope.assignGroupsRunOptions.client) {
                clientID = $scope.assignGroupsRunOptions.client.clientId;
                clientName = $scope.assignGroupsRunOptions.client.clientName;
            }
            var searchBar = document.querySelector('.deloitte-user-popup form[name="searchForm"] input');
            searchBar.placeholder = 'Please enter a keyword to search...';
            searchBar.value = '';

            $scope.selectedGroupRows = {};
            preselectedGroup = {};

            if ($scope.assignGroupsRunOptions.global) {
                if ($scope.assignGroupsRunOptions.customFilters) {
                    $scope.listGroupstDataSource.filter($scope.assignGroupsRunOptions.customFilters);
                }
            } else if ($scope.assignGroupsRunOptions.module) {
                if ($scope.selectedModules.list) {
                    modules = $scope.selectedModules.list.map(function (item) {
                        return {id: item.id, name: item.name};
                    });
                } else if ($scope.selectedModules) {
                    modules = $scope.selectedModules.map(function (item) {
                        return {id: item.id, name: item.name};
                    });
                }

                $scope.modulesSelected.id = $scope.assignGroupsRunOptions.preselectModuleId || modules[0].id;

                var filter = {
                    field: 'moduleId',
                    operator: 'eq',
                    value: $scope.assignGroupsRunOptions.preselectModuleId
                };

                if ($scope.assignGroupsRunOptions.customFilters) {
                    filter = [{
                        logic: 'and',
                        filters: [filter, $scope.assignGroupsRunOptions.customFilters]
                    }];
                }

                $scope.listGroupstDataSource.filter(filter);

                $scope.modulesOptions = {
                    dataSource: modules,
                    dataTextField: 'name',
                    dataValueField: 'id',
                    valuePrimitive: true,
                    change: function () {
                        var filter = {};
                        if ($scope.assignGroupsRunOptions.module) {
                            filter = {field: 'moduleId', operator: 'eq', value: $scope.modulesSelected.id};
                            if ($scope.assignGroupsRunOptions.customFilters) {
                                filter = [{
                                    logic: 'and',
                                    filters: [filter, $scope.assignGroupsRunOptions.customFilters]
                                }];
                            }
                        }
                        var initialFilter = $scope.listGroupstDataSource.filter();

                        if (initialFilter && initialFilter.filters) {
                            if (initialFilter.filters.some(function (item) {
                                    return item.field === 'moduleId' && (item.value = $scope.modulesSelected.id) ||
                                        item.filters && item.filters[0].field === 'moduleId' && (item.filters[0].value = $scope.modulesSelected.id);
                                })) {
                                $scope.listGroupstDataSource.filter(initialFilter);
                            } else {
                                $scope.listGroupstDataSource.filter([initialFilter, filter]);
                            }
                        } else {
                            $scope.listGroupstDataSource.filter(filter);
                        }
                    }
                };
            }

            if ($scope.assignGroupsRunOptions.gridClientColumn) {
                if ($scope.listGroupsOptions.columns.length === 2) { // conditions shouldn't be merged
                    $scope.listGroupsOptions.columns.push({
                        title: 'Client Name',
                        template: function (dataItem) {
                            return (dataItem.clients && dataItem.clients.length > 0 ? _.escape(dataItem.clients[0].name) : '');
                        }
                    });
                }
            } else if ($scope.listGroupsOptions.columns.length === 3) {
                $scope.listGroupsOptions.columns.pop();
            }
        });

        $scope.addGroups = function () {
            function getSelectedGroups(groupId, groups, selectedModule) {
                var roles = [];

                if ($scope.selectedGroupRows[groupId].authStatements && $scope.selectedGroupRows[groupId].authStatements.length) {
                    $scope.selectedGroupRows[groupId].authStatements.forEach(function (item) {
                        roles.push(item.tipRoleId);
                    });
                }
                groups.push({
                    id: groupId,
                    name: $scope.selectedGroupRows[groupId].name,
                    roles: roles,
                    clients: $scope.selectedGroupRows[groupId].clients || [], // need for checking special cases about Module Client groups or Global non-Client
                    parentIds: $scope.selectedGroupRows[groupId].parentIds || [],
                    moduleId: selectedModule ? selectedModule.id : null,
                    module: {
                        id: selectedModule ? selectedModule.id : null,
                        name: selectedModule ? selectedModule.name : ''
                    }
                });

            }

            var selectedModule = $scope.assignGroupsRunOptions.module ? modules.filter(function (item) {
                return item.id === $scope.modulesSelected.id;
            })[0] : null;
            var groups = [];
            var groupsToAdd = [];
            var groupsToRemove = [];
            if ($scope.assignGroupsRunOptions.module) {
                for (var groupId in $scope.selectedGroupRows) {
                    if ($scope.selectedGroupRows[groupId].moduleId === $scope.modulesSelected.id) {
                        getSelectedGroups(groupId, groups, selectedModule);
                    }
                }
            }

            if ($scope.assignGroupsRunOptions.global) {
                for (var groupId in $scope.selectedGroupRows) {
                    if (!$scope.selectedGroupRows[groupId].moduleId) {
                        getSelectedGroups(groupId, groups, selectedModule);
                    }
                }
            }

            var selectedIds = groups.map(function (item) {
                return item.id;
            });
            for (var groupId in $scope.selectedGroupRows) {
                (selectedIds.indexOf(groupId) === -1) && (delete $scope.selectedGroupRows[groupId]);
            }

            groups.forEach(function (group) {
                if (!preselectedGroup[group.id]) {
                    groupsToAdd.push(group);
                } else {
                    delete preselectedGroup[group.id];
                }
            });

            for (var groupId in preselectedGroup) {
                if ($scope.assignGroupsRunOptions.global || preselectedGroup[groupId].moduleId === $scope.modulesSelected.id) {
                    groupsToRemove.push(preselectedGroup[groupId]);
                }
            }

            $scope.updateGroupsByModule(selectedModule, groupsToAdd, groupsToRemove);

            $scope.assignGroupsClose();
        };

        $scope.closeWindow = function () {
            $scope.assignGroupsClose();
        };

        $scope.listGroupstDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: apiService.groups.get + '?$expand=authStatements,clients($select=id,name)'
                },
                parameterMap: commonConfig.fixODataV4FilterParameterMap
            },
            schema: {
                model: {
                    id: 'id'
                }
            },
            sort: {field: 'name', dir: 'asc'},
            pageSize: 5,
            serverPaging: true,
            serverFiltering: true,
            serverSorting: true
        });

        $scope.listGroupsOptions = {
            autoBind: false,
            scrollable: true,
            groupable: false,
            filterable: false,
            selectable: 'row',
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
                refresh: false
            },
            change: function (e) {
                if ($scope.assignGroupsRunOptions.anyClient) {
                    return;
                }
                var selectedRows = this.select();
                var selectedDataItems = [];
                for (var i = 0; i < selectedRows.length; i++) {
                    var dataItem = this.dataItem(selectedRows[i]);
                    selectedDataItems.push(dataItem);
                }

                var value = _.last(selectedDataItems);
                $timeout.cancel($scope.vldTimeoutPromise);
                if (value.clients.length > 0 && value.clients[0].id !== clientID) {
                    $scope.groupsSelectionIssue.text = 'This user can be assigned only to group created for client ' + clientName + '.';
                    $scope.vldTimeoutPromise = $timeout(function () {
                        $scope.groupsSelectionIssue.value = false;
                    }, $scope.groupsSelectionIssue.timeout);
                    $scope.$apply('groupsSelectionIssue.value = true;');
                } else {
                    $scope.$apply('groupsSelectionIssue.value = false;');
                }
            },
            tipCheckboxEnabled: function (dataItem) {
                if ($scope.assignGroupsRunOptions.anyClient) {
                    return true;
                }
                if (dataItem.clients.length > 0) {
                    return clientID === dataItem.clients[0].id;
                }
                return true;
            },
            dataBound: function (e) {
                if (!groupAssignGrid) {
                    groupAssignGrid = $('#groupAssignGrid');
                }
                var items = (e.sender && e.sender.dataItems()) || (e[0] && e[0].sender && e[0].sender.dataItems());
                var filterIds = [];

                items.forEach(function (group) {
                    filterIds.push(group.id);
                });

                if ($scope.userDetails && filterIds.length) {
                    tipLoader.startComponentLoader(groupAssignGrid, 'sm');
                    var urls = generateUrl(apiService.user.getGroups($scope.userDetails.tipUserId || $scope.userDetails.id), filterIds);
                    paginalHttpService.getAll(urls).then(function (response) {
                            var data_key;
                            if (response[0].hasOwnProperty('Total')) {
                                data_key = 'DataPage';
                            } else {
                                data_key = 'value';
                            }
                            response.forEach(function (resp) {
                                resp[data_key].forEach(function (group) {
                                    $scope.selectedGroupRows[group.id] = group;
                                    preselectedGroup[group.id] = group;
                                });
                            });
                        },
                        function (e) {
                            errorService.handle(e);
                        })
                        .finally(function () {
                            tipLoader.stopComponentLoader(groupAssignGrid);
                        });
                }
            },
            // if $scope.assignGroupsRunOptions.gridClientColumn === true, then this columns list willl be extended by Client Name column
            // search in code usage of '$scope.assignGroupsRunOptions.gridClientColumn'
            columns: [{
                tipCheckbox: true
            }, {
                field: 'name',
                title: 'Group Name',
                fullSearch: true
            }]
        };

        function generateUrl(url, ids, filter) {
            function _gFilter(ids) {
                return _.map(ids, function (id) {
                    return 'id+eq+' + id;
                }).join('+or+');
            }

            var result = [];
            var MAX_URL = paginalHttpService.MAX_URL;
            if (url.indexOf('?') > -1) {
                url += '&';
            } else {
                url += '?';
            }
            filter = filter ? filter : '$filter=';

            var current_length = url.length + filter.length + '&$top=XX'.length;

            var ids_l = ids.length;

            var full_length = current_length + (ids_l * ('id+eq++or+'.length + ids[0].length) - '+or+'.length);

            if (full_length > MAX_URL) {
                // have to split into chunks
                var bigger_in = Math.round(full_length / MAX_URL) + 1;

                var arrOfIds = _.chunk(ids, Math.round(ids_l / bigger_in));

                result = _.map(arrOfIds, function (ids) {
                    return url + filter + _gFilter(ids) + '&$top=' + ids.length;
                });

            } else {
                result = [url + filter + _gFilter(ids) + '&$top=' + ids.length];
            }

            return result;
        }
    }
})();
