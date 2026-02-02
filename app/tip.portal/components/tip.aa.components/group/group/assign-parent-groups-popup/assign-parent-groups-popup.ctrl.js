(function () {
    'use strict';
    angular.module('tip.portal.components.aa.group').controller('tip.portal.components.aa.group.AssignParentGroupController', AssignParentGroupController);

    AssignParentGroupController.$inject = ['$scope', 'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.event-emitter.eventEmitter', 'commonConfig'];

    function AssignParentGroupController($scope, apiService, eventEmitter, commonConfig) {
        var modules;

        $scope.modulesOptions = {};

        eventEmitter.on($scope, 'assign-groups-popup:open', function(){
            var searchBar = document.querySelector('.deloitte-user-popup.add-parent-group-popup form[name="searchForm"] input');
            searchBar.placeholder = 'Please enter a keyword to search...';
            searchBar.value = '';

            $scope.selectedGroupRows = {};
            angular.copy($scope.selectedGroups, $scope.selectedGroupRows);

            $scope.listGroupstDataSource.data().empty();

            if ($scope.currentGroupId) {
                $scope.listGroupstDataSource.filter({
                    filters: [
                        { field: 'moduleId', operator: 'eq', value: $scope.selectedModule.id },
                        { field: 'id', operator: 'ne', value: $scope.currentGroupId }
                    ]
                });
            } else if($scope.isAssignGroupsPopupFiltersEmpty){
                $scope.listGroupstDataSource.filter({});
            }else {
                // group create state
                $scope.listGroupstDataSource.filter({ field: 'moduleId', operator: 'eq', value: $scope.selectedModule.id });
            }
        });

        $scope.addGroups = function(){
            var groups = [];
            var roles = [];

            for(var groupId in $scope.selectedGroupRows){
                roles = [];

                if($scope.selectedGroupRows[groupId].authStatements && $scope.selectedGroupRows[groupId].authStatements.length){
                    $scope.selectedGroupRows[groupId].authStatements.forEach(function(item){
                        roles.push(item.tipRoleId);
                    });
                }

                groups.push({
                    id: groupId,
                    name: $scope.selectedGroupRows[groupId].name,
                    roles: roles,
                    clients: $scope.selectedGroupRows[groupId].clients,
                    authStatements: $scope.selectedGroupRows[groupId].authStatements,
                    parentIds: $scope.selectedGroupRows[groupId].parentIds || [],
                    moduleId: $scope.selectedGroupRows[groupId].moduleId
                });
            }

            $scope.updateParentGroups(groups);

            angular.copy($scope.selectedGroupRows, $scope.selectedGroups);

            $scope.assignGroupsClose();
        };

        $scope.closeWindow = function () {
            $scope.assignGroupsClose();
        };

        $scope.listGroupstDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: apiService.groups.get + '?$expand=authStatements($expand=tipRole),clients',
                    beforeSend: function (e, request) {
                        $scope.assignParentGroupBeforeSend && $scope.assignParentGroupBeforeSend(e, request);
                    }
                },
                parameterMap: commonConfig.fixODataV4FilterParameterMap,
            },
            schema: {
                model: {
                    id: 'id'
                }
            },
            sort: { field: 'name', dir: 'asc' },
            pageSize: 5,
            serverPaging: true,
            serverFiltering: true
        });

        $scope.listGroupsOptions = {
            autoBind: false,
            scrollable: true,
            groupable : false,
            filterable: false,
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
            columns: [
                {
                    tipCheckbox: true
                }, {
                    field: 'name',
                    title: 'Group Name',
                    fullSearch: true
                }
            ]
        };
    }
})();
