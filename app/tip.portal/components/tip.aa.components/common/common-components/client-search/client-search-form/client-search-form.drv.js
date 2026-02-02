(function () {
    'use strict';

    angular.module('tip.portal.components.aa.common-components')
        .directive('tipAaClientSearchForm', ['$state', '$interval', 'tipGridCollection', function ($state, $interval, tipGridCollection) {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/common/common-components/client-search/client-search-form/client-search-form.html',
                scope: {
                    configuration: '=',
                    grids: '='
                },
                controller: ['$scope', 'portalConfig', function ($scope, portalConfig) {
                    var adminState = portalConfig.getCurrentModuleAdminState();

                    angular.forEach($scope.configuration.entityOptions, function (item) {
                        if (angular.isUndefined($scope.configuration.searchOptions[item.value])) {
                            $scope.configuration.searchOptions[item.value] = [];
                        }

                        angular.forEach($scope.configuration.searchOptions[item.value], function (filterItem, idx) {
                            if (angular.isUndefined($scope.configuration.searchOptions[item.value][idx].minLength)) {
                                $scope.configuration.searchOptions[item.value][idx].minLength = 1;
                            }

                            if (angular.isUndefined($scope.configuration.searchOptions[item.value][idx].maxLength)) {
                                $scope.configuration.searchOptions[item.value][idx].maxLength = 35;
                            }
                        });
                    });

                    $scope.onEntityTypeChange = function (e) {
                        $scope.searchText = '';
                        preselectSearchType();
                        preselectFieldConfig();
                        preselectSearchTypes();
                        generatePlaceholder();

                        $scope.$emit('tipui.search.entityType.changed', {
                            selectedEntityType: $scope.selectedEntityType
                        });
                    };

                    $scope.onSearchTypeChange = function (e) {
                        preselectFieldConfig();
                        generatePlaceholder();
                    };

                    $scope.onSearchEntityTypeChange = function (e) {
                        $scope.$emit('tipui.search.entityTypes.changed', {
                            selectedEntityTypes: $scope.searchTypesSelected
                        });
                    };

                    $scope.clearSearch = function () {
                        $scope.searchText = '';
                    };

                    $scope.search = function () {
                        if (isSearchAllowed()) {
                            $scope.$emit('tipui.search.performed', {
                                selectedEntityType: $scope.selectedEntityType,
                                selectedSearchType: $scope.selectedSearchType,
                                searchText: $scope.searchText,
                                searchTypesSelected: $scope.searchTypesSelected
                            });

                            !$scope.configuration.disabledState && $state.transitionTo(adminState + '.aa.client-search',
                                {
                                    entityType: $scope.selectedEntityType,
                                    searchQuery: 'entityType=' + $scope.selectedEntityType +
                                    '&searchType=' + $scope.selectedSearchType +
                                    '&text=' + $scope.searchText.replace(/%/g, '%25').replace(/\//g, '%2F').replace(/&/g, '%26')
                                },
                                {
                                    location: true,
                                    inherit: true,
                                    relative: $state.$current,
                                    notify: false
                                }
                            );

                            var filters = $scope.grids[$scope.searchTypesSelected].filters[$scope.selectedSearchType].filter($scope.searchText);

                            var stop = $interval(function () {
                                var grid = tipGridCollection.get($scope.searchTypesSelected + 'DataGrid');
                                if (grid && $scope.searchTypesSelected) {
                                    if (grid.dataSource.page() !== 1) {
                                        grid.dataSource.page(1);
                                    }
                                    grid.dataSource.term = filters.value;
                                    grid.dataSource.searchFields = filters.field;
                                    grid.dataSource.searchType = 'Contains';
                                    grid.dataSource.read();
                                    $interval.cancel(stop);
                                }
                            }, 10);
                        }
                    };

                    $scope.searchTypesOptions = {
                        valuePrimitive: true,
                        dataTextField: 'type',
                        dataValueField: 'id',
                        dataSource: [{
                            type: 'Local',
                            id: 'localClient'
                        }, {
                            type: 'Global',
                            id: 'globalClient'
                        }]
                    };
                    if (!$scope.configuration.disabledState && angular.isDefined($scope.configuration.searchParams.entityType) && angular.isDefined($scope.configuration.searchParams.searchType) && angular.isDefined($scope.configuration.searchParams.text)) {
                        $scope.selectedEntityType = getSelectedEntityType($scope.configuration.searchParams.entityType);
                        $scope.selectedSearchType = getSelectedSearchType($scope.configuration.searchParams.searchType);
                        $scope.searchText = $scope.configuration.searchParams.text;
                        $scope.searchTypesSelected = $scope.configuration.searchParams.searchTypes;
                        preselectFieldConfig();

                        $scope.search();
                    } else {
                        preselectEntityType();
                        preselectSearchType();
                        preselectFieldConfig();
                        preselectSearchTypes();
                        generatePlaceholder();
                    }

                    function preselectEntityType() {
                        $scope.selectedEntityType = $scope.configuration.entityOptions[0].value;
                    }

                    function preselectSearchType() {
                        $scope.selectedSearchType = $scope.configuration.searchOptions[$scope.selectedEntityType][0].value;
                    }

                    function preselectSearchTypes() {
                        if ($scope.configuration.defaultSelectedSearchTypes) {
                            $scope.searchTypesSelected = $scope.configuration.defaultSelectedSearchTypes;
                        } else {
                            $scope.searchTypesSelected = getDefaultFilter();
                        }
                    }

                    function preselectFieldConfig() {
                        $scope.selectedFieldConfig = $scope.configuration.searchOptions[$scope.selectedEntityType].filter(function (filterItem) {
                            return filterItem.value === $scope.selectedSearchType;
                        })[0];
                    }

                    function isSearchAllowed() {
                        return $scope.searchText.length >= $scope.selectedFieldConfig.minLength && $scope.searchText.length <= $scope.selectedFieldConfig.maxLength;
                    }

                    function generatePlaceholder() {
                        $scope.placeholder = 'Enter at least ' + $scope.selectedFieldConfig.minLength + ' character' + ($scope.selectedFieldConfig.minLength > 1 ? 's' : '') + ' to perform the search';
                    }

                    function getDefaultFilter() {
                        return $scope.configuration.searchTypesDataSource[$scope.selectedEntityType][0].id;
                    }

                    function getSelectedEntityType(entityType) {
                        var items = $scope.configuration.entityOptions.map(function (item) {
                            return item.value;
                        });

                        if (items.indexOf(entityType) === -1) {
                            return items[0];
                        }

                        return entityType;
                    }

                    function getSelectedSearchType(searchType) {
                        var items = $scope.configuration.searchOptions[$scope.selectedEntityType].map(function (item) {
                            return item.value;
                        });

                        if (items.indexOf(searchType) === -1) {
                            return items[0];
                        }

                        return searchType;
                    }

                    function getSearchTypesSelected(searchTypes) {
                        var items = $scope.configuration.searchTypesDataSource[$scope.selectedEntityType].map(function (item) {
                            return item.id;
                        });

                        return searchTypes.filter(function (item) {
                            return items.indexOf(item) > -1;
                        });
                    }

                    function updateSearchFilters(dataSource, field, operator, value) {
                        var newFilter = {field: field, operator: operator, value: value};
                        var filters = null;
                        if (dataSource.filter() !== null) {
                            filters = dataSource.filter().filters;
                        }
                        if (filters === null) {
                            filters = [newFilter];
                        }
                        else {
                            var isNew = true;
                            var index = 0;
                            for (index = 0; index < filters.length; index++) {
                                if (filters[index].field === field) {
                                    isNew = false;
                                    break;
                                }
                            }
                            if (isNew) {
                                filters.push(newFilter);
                            }
                            else {
                                filters[index] = newFilter;
                            }
                        }
                        dataSource.filter(filters);
                    }
                }]
            };
        }]);

})();
