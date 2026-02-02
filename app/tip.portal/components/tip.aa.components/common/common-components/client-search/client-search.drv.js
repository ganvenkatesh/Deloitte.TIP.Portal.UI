(function () {
    'use strict';

    angular.module('tip.portal.components.aa.common-components').directive('tipAaClientSearch', [
        '$location',
        '$state',
        '$stateParams',
        '$timeout',
        'aaClientSearchService',
        'tip.portal.components.aa.handler.errorService',
        function ($location,
                  $state,
                  $stateParams,
                  $timeout,
                  aaClientSearchService,
                  errorService) {

            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/common/common-components/client-search/client-search.html',
                scope: {
                    configuration: '=?',
                    clearSelectedRows: '=?'
                },
                link: function ($scope) {
                    !$scope.configuration && ($scope.configuration = {});

                    var localClientDataSource;
                    var globalClientDataSource;
                    var localClientOptions;
                    var globalClientOptions;

                    var paging;

                    localClientDataSource = aaClientSearchService.localClientDataSource();
                    localClientDataSource.bind('error', function (e) {
                        unauthorizeHandler(e);
                    });
                    localClientOptions = aaClientSearchService.localClientOptions();

                    globalClientDataSource = aaClientSearchService.globalClientDataSource();
                    globalClientDataSource.bind('error', function (e) {
                        unauthorizeHandler(e);
                    });
                    globalClientOptions = aaClientSearchService.globalClientOptions();

                    $scope.configuration = $scope.configuration || {};
                    $scope.configuration.gridOptions = $scope.configuration.gridOptions || {};

                    var getQueryStringObject = function (qstr) {
                        var query = {};
                        var a = (qstr[0] === '?' ?
                            qstr.substr(1) :
                            qstr).split('&');
                        for (var i = 0; i < a.length; i++) {
                            var b = a[i].split('=');
                            query[decodeURIComponent(
                                b[0])] = decodeURIComponent(b[1] || '');
                        }
                        return query;
                    };

                    var searchTypesClient = [
                        {type: 'Global', id: 'globalClient'},
                        {type: 'Local', id: 'localClient'}
                    ];

                    $scope.moduleOptions = {
                        formConfiguration: {
                            searchParams: angular.isDefined($stateParams.searchQuery)
                                            ? getQueryStringObject($stateParams.searchQuery)
                                            : angular.isDefined($scope.configuration.searchParams) ? $scope.configuration.searchParams : {},
                            entityOptions: [
                                {label: 'Client', value: 'client'}
                            ],
                            searchTypesDataSource: {
                                'client': searchTypesClient
                            },
                            searchOptions: {
                                'client': [
                                    {
                                        label: 'Name',
                                        minLength: 3,
                                        value: 'name'
                                    }, {
                                        label: 'ID (Unique, system-generated identifier)',
                                        minLength: 3,
                                        value: 'id'
                                    }
                                ]
                            },
                            title: {
                                disabled: false
                            },
                            disabledState: $scope.configuration.gridOptions &&
                                           $scope.configuration.gridOptions.selectClient &&
                                           $scope.configuration.gridOptions.selectClient.enabled || $scope.configuration.disabledState
                        },
                        grids: {
                            localClient: {
                                dataSource: localClientDataSource,
                                options: localClientOptions,
                                filters: {
                                    name: {
                                        filter: function (value) {
                                            return {
                                                field: 'LClientName',
                                                value: value
                                            };
                                        }
                                    }
                                }
                            },
                            globalClient: {
                                dataSource: globalClientDataSource,
                                options: globalClientOptions,
                                filters: {
                                    name: {
                                        filter: function (value) {
                                            return {
                                                field: 'LClientName',
                                                value: value
                                            };
                                        }
                                    }
                                }
                            }
                        }
                    };

                    if ($scope.configuration.searchFormOptions) {
                        if ($scope.configuration.searchFormOptions.searchTypesDataSource) {
                            $scope.moduleOptions.formConfiguration.searchTypesDataSource = angular.copy($scope.configuration.searchFormOptions.searchTypesDataSource);
                        }

                        if ($scope.configuration.searchFormOptions.searchOptions) {
                            $scope.moduleOptions.formConfiguration.searchOptions = angular.copy($scope.configuration.searchFormOptions.searchOptions);
                        }

                        var searchOptions = $scope.moduleOptions.formConfiguration.searchOptions;
                        var searchTypes = $scope.moduleOptions.formConfiguration.searchTypesDataSource;

                        $scope.moduleOptions.formConfiguration.defaultSelectedSearchTypes = angular.copy($scope.configuration.searchFormOptions.defaultSelectedSearchTypes);

                        $scope.moduleOptions.formConfiguration.entityOptions = $scope.moduleOptions.formConfiguration.entityOptions.filter(function (item) {
                            var byItem, searchFormOption = angular.copy($scope.configuration.searchFormOptions[item.value]);

                            if (searchFormOption) {
                                if (searchFormOption.disabled) {
                                    return false;
                                } else {
                                    byItem = searchFormOption.by;

                                    if (byItem) {
                                        searchOptions[item.value] = searchOptions[item.value].filter(function (searchItem) {
                                            var byItemVal = byItem[searchItem.value];

                                            delete byItem[searchItem.value];

                                            if (byItemVal) {
                                                if (byItemVal.disabled) {
                                                    return false;
                                                } else {
                                                    for (var propName in byItemVal) {
                                                        searchItem[propName] = byItemVal[propName];
                                                    }
                                                }
                                            }

                                            return true;
                                        });

                                        // custom items
                                        for (var propName in byItem) {
                                            searchOptions[item.value].push(byItem[propName]);
                                            $scope.moduleOptions.grids[item.value].filters[propName] = {filter: byItem[propName].filter};
                                        }
                                    }
                                    if (searchFormOption.in) {
                                        searchTypes[item.value] = searchTypes[item.value].filter(function (searchItem) {
                                            var inItem = searchFormOption.in[searchItem.id.toLowerCase()];
                                            if (inItem && inItem.disabled) {
                                                return false;
                                            }

                                            return true;
                                        });
                                    }
                                }
                            }

                            return true;
                        });

                        if ($scope.configuration.searchFormOptions.title &&
                            $scope.configuration.searchFormOptions.title.disabled) {
                            $scope.moduleOptions.formConfiguration.title.disabled = true;
                        }
                    }

                    if (!$scope.configuration.gridOptions && $scope.configuration.columnsOptions) {
                        if ($scope.configuration.columnsOptions.client) {
                            localClientOptions.columns = angular.copy($scope.configuration.columnsOptions.client);
                            globalClientOptions.columns = angular.copy($scope.configuration.columnsOptions.client);
                        }
                    }

                    if ($scope.configuration.gridOptions) {
                        if ($scope.configuration.gridOptions.clientActions && $scope.configuration.gridOptions.clientActions.disabled) {
                            localClientOptions.columns.splice(0, 1);
                            globalClientOptions.columns.splice(0, 1);
                        }

                        if ($scope.configuration.columnsOptions) {
                            if ($scope.configuration.columnsOptions.client) {
                                localClientOptions.columns = angular.copy($scope.configuration.columnsOptions.client);
                                globalClientOptions.columns = angular.copy($scope.configuration.columnsOptions.client);
                            }
                        }

                        if ($scope.configuration.gridOptions.clientActions && $scope.configuration.gridOptions.clientActions.actions) {
                            localClientOptions.actions = angular.copy($scope.configuration.gridOptions.clientActions.actions);
                            globalClientOptions.actions = angular.copy($scope.configuration.gridOptions.clientActions.actions);
                        }

                        if ($scope.configuration.gridOptions.paging) {
                            if ($scope.configuration.gridOptions.paging.client) {
                                paging = $scope.configuration.gridOptions.paging.client;

                                paging.pageSize &&
                                (localClientDataSource.options.pageSize = paging.pageSize) &&
                                (localClientDataSource._pageSize = paging.pageSize);

                                paging.pageSize &&
                                (globalClientDataSource.options.pageSize = paging.pageSize) &&
                                (globalClientDataSource._pageSize = paging.pageSize);

                                if (paging.pageSizes) {
                                    !localClientOptions.pageable &&
                                    (localClientOptions.pageable = {});
                                    localClientOptions.pageable.pageSizes = paging.pageSizes;
                                    !globalClientOptions.pageable &&
                                    (globalClientOptions.pageable = {});
                                    globalClientOptions.pageable.pageSizes = paging.pageSizes;
                                }
                            }
                        }

                        if ($scope.configuration.gridOptions.selectClient && $scope.configuration.gridOptions.selectClient.enabled) {
                            $scope.selectedRows = {};
                            globalClientOptions.columns.unshift({
                                field: 'clientRadio',
                                hideDisabled: true,
                                tipRadio: true,
                                coolumnMenu: false,
                                sortable: false,
                                template: '<span class="radio"><label><input type="radio" ng-model="selectedRows[dataItem.id]" ng-value="dataItem" ng-change="executors.clientRadio(dataItem)"/><span></span></label></span>',
                                executor: function (dataItem) {
                                    $timeout(function () {
                                        for (var row in $scope.selectedRows) {
                                            if (row !== dataItem.id) {
                                                delete $scope.selectedRows[row];
                                            }
                                        }
                                    });

                                    $scope.configuration.gridOptions.selectClient.callback &&
                                    $scope.configuration.gridOptions.selectClient.callback(dataItem);
                                },
                                width: 55
                            });

                            localClientOptions.columns.unshift({
                                field: 'clientRadio',
                                hideDisabled: true,
                                coolumnMenu: false,
                                tipRadio: true,
                                sortable: false,
                                template: '<span class="radio"><label><input type="radio" ng-model="selectedRows[dataItem.id]" ng-value="dataItem" ng-change="executors.clientRadio(dataItem)"/><span></span></label></span>',
                                executor: function (dataItem) {
                                    $timeout(function () {
                                        for (var row in $scope.selectedRows) {
                                            if (row !== dataItem.id) {
                                                delete $scope.selectedRows[row];
                                            }
                                        }
                                    });

                                    $scope.configuration.gridOptions.selectClient.callback &&
                                    $scope.configuration.gridOptions.selectClient.callback(dataItem);
                                },
                                width: 55
                            });
                        }
                    }

                    $scope.$on('tipui.search.performed',
                        function (event, options) {
                            if (!$scope.moduleOptions.formConfiguration.disabledState) {
                                $stateParams.searchQuery = $.param({
                                    entityType: options.selectedEntityType,
                                    searchType: options.selectedSearchType,
                                    text: options.searchText,
                                    searchTypes: options.searchTypesSelected
                                });
                            }

                            $scope.selectedSearchTypes = options.searchTypesSelected;
                            $scope.selectedEntityType = options.selectedEntityType;
                            $scope.searchPerformed = true;
                        });

                    function unauthorizeHandler(e) {
                        var grid = $scope.moduleOptions.grids[$scope.selectedSearchTypes];
                        grid && grid.dataSource &&
                        grid.dataSource.cancelChanges &&
                        grid.dataSource.cancelChanges();

                        errorService.handle(e);
                    }

                    $scope.clearSelectedRows = function () {
                        $scope.selectedRows = {};
                    };
                }
            };
        }]);
})();
