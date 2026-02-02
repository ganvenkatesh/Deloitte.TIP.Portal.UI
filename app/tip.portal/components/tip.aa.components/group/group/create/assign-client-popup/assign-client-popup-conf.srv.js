(function () {
    'use strict';

    angular.module('tip.portal.components.aa.group').factory('tip.portal.components.aa.group.config-service', ['aaClientSearchService', 'portalConfig',
        function (aaClientSearchService, portalConfig) {

            var options = {};
            var localClientDataSource = aaClientSearchService.localClientDataSource();
            var localClientOptions = aaClientSearchService.localClientOptions();

            var globalClientDataSource = aaClientSearchService.globalClientDataSource();
            var globalClientOptions = aaClientSearchService.globalClientOptions();

            localClientDataSource.pageSize(5);
            globalClientDataSource.pageSize(5);

            localClientOptions.pageable = {
                pageSizes: [5, 10, 20, 30]
            };
            globalClientOptions.pageable = {
                pageSizes: [5, 10, 20, 30]
            };

            // Replace actions column with radio button
            localClientOptions.columns.splice(0, 1);
            globalClientOptions.columns.splice(0, 1);

            localClientOptions.columns.unshift({
                field: 'clientRadio',
                tipRadio: true,
                sortable: false,
                template: '<span class="radio"><label><input type="radio" ng-model="selectedRows[dataItem.id]" ng-value="dataItem" ng-change="executors.clientRadio(dataItem)"/><span></span></label></span>',
                executor: function (dataItem) {
                    options.selectClient && options.selectClient(dataItem);
                },
                width: 55
            });
            globalClientOptions.columns.unshift({
                field: 'clientRadio',
                tipRadio: true,
                sortable: false,
                template: '<span class="radio"><label><input type="radio" ng-model="selectedRows[dataItem.id]" ng-value="dataItem" ng-change="executors.clientRadio(dataItem)"/><span></span></label></span>',
                executor: function (dataItem) {
                    options.selectClient && options.selectClient(dataItem);
                },
                width: 55
            });

            var searchTypesClient = [
                {type: 'Global', id: 'globalClient'},
                {type: 'Local', id: 'localClient'}
            ];

            return {
                init: function (data) {
                    options = data;
                },
                formConfiguration: {
                    searchParams: {},
                    entityOptions: [
                        {label: 'Client', value: 'client'}
                    ],
                    searchTypesDataSource: {
                        'client': searchTypesClient
                    },
                    defaultSelectedSearchTypes: 'globalClient',
                    searchOptions: {
                        'client': [
                            {label: 'Name', minLength: 3, value: 'name'}
                        ]
                    },
                    title: {
                        disabled: true
                    },
                    disabledState: true
                },
                grids: {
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
                    },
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
                    }
                }
            };
        }]);
})();
