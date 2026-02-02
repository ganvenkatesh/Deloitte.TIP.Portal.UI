(function () {
    'use strict';

    angular.module('tip.portal.components.aa.common-components')
        .factory('aaClientSearchService', [
            '$state',
            '$stateParams',
            '$timeout',
            'commonConfig',
            'CONFIG',
            function ($state,
                      $stateParams,
                      $timeout,
                      commonConfig,
                      CONFIG) {

                var filter, odataFilter;

                function capitalizeFirstLetter(string) {
                    return string.charAt(0).toUpperCase() + string.slice(1);
                }

                function modifyFilter(filters) {
                    filters.forEach(function (item) {
                        if (_.isArray(item.filters)) {
                            modifyFilter(item.filters);
                        } else if (item.field) {
                            item.field = capitalizeFirstLetter(item.field);
                        }
                    });
                }

                function isEqual(value, other) {

                    if (value === null && other === null || value === undefined && other === undefined) {
                        return true;
                    }
                    // Get the value type
                    var type = Object.prototype.toString.call(value);

                    // If the two objects are not the same type, return false
                    if (type !== Object.prototype.toString.call(other)) {
                        return false;
                    }

                    // If items are not an object or array, return false
                    if (['[object Array]', '[object Object]'].indexOf(type) < 0) {
                        return false;
                    }

                    // Compare the length of the length of the two items
                    var valueLen = type === '[object Array]' ? value.length : Object.keys(value).length;
                    var otherLen = type === '[object Array]' ? other.length : Object.keys(other).length;
                    if (valueLen !== otherLen) {
                        return false;
                    }

                    // Compare two items
                    var compare = function (item1, item2) {

                        // Get the object type
                        var itemType = Object.prototype.toString.call(item1);

                        // If an object or array, compare recursively
                        if (['[object Array]', '[object Object]'].indexOf(itemType) >= 0) {
                            if (!isEqual(item1, item2)) {
                                return false;
                            }
                        }

                        // Otherwise, do a simple comparison
                        else {

                            // If the two items are not the same type, return false
                            if (itemType !== Object.prototype.toString.call(item2)) {
                                return false;
                            }

                            // Else if it's a function, convert to a string and compare
                            // Otherwise, just compare
                            if (itemType === '[object Function]') {
                                if (item1.toString() !== item2.toString()) {
                                    return false;
                                }
                            } else {
                                if (item1 !== item2) {
                                    return false;
                                }
                            }

                        }
                    };

                    // Compare properties
                    if (type === '[object Array]') {
                        for (var i = 0; i < valueLen; i++) {
                            if (compare(value[i], other[i]) === false) {
                                return false;
                            }
                        }
                    } else {
                        for (var key in value) {
                            if (value.hasOwnProperty(key)) {
                                if (compare(value[key], other[key]) === false) {
                                    return false;
                                }
                            }
                        }
                    }

                    // If nothing failed, return true
                    return true;

                }

                return {
                    localClientOptions: function (options) {
                        return {
                            autoBind: false,
                            filterable: {
                                extra: false,
                                operators: {
                                    string: {
                                        eq: 'Equal to',
                                        ne: 'Not equal',
                                        gt: 'Greater than',
                                        ge: 'Greater than or equal',
                                        lt: 'Less than',
                                        le: 'Less than or equal'
                                    }
                                }
                            },
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: true,
                                checkAll: false,
                                columnManager: true,
                                presetsManager: false,
                                exportManager: false,
                                refresh: true
                            },
                            groupable: true,
                            scrollable: true,
                            actions: [],
                            columns: [
                                {
                                    tipAction: true,
                                    stickyPosition: 1
                                },
                                // COMMON FIELDS
                                {
                                    field: 'clientName',
                                    title: 'Client Name',
                                    width: 300
                                }, {
                                    field: 'id',
                                    title: 'ID',
                                    filterable: false,
                                    width: 130
                                }, {
                                    field: 'sourceSystemCode',
                                    title: 'Source System Code',
                                    hidden: false,
                                    width: 250
                                }, {
                                    field: 'configurationSubType',
                                    title: 'Configuration Sub Type',
                                    hidden: false,
                                    width: 250
                                }
                            ]
                        };
                    },

                    localClientDataSource: function (guid) {
                        var local = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: CONFIG.SET_OF_URLS.CC_ENDPOINT + '/clients/odata/LocalClients' +
                                    (angular.isUndefined(guid) ?
                                        '/Search' :
                                        '(' + guid + ')')
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'read') {
                                        options.filter = odataFilter;
                                        var json = commonConfig.fixODataV4FilterParameterMap(options, type);
                                        if (angular.isUndefined(guid)) {
                                            json.term = local.term || '*';
                                            json.searchType = 'Contains';
                                            if (local.searchFields) {
                                                json.searchFields = local.searchFields;
                                            }
                                            json.$top = CONFIG.ccTop || 50;
                                        }
                                        delete json.$count;
                                        delete json.$skip;
                                        delete json.$format;
                                        return json;
                                    }
                                }
                            },
                            change: function (e) {
                                var newFilter = angular.copy(e.sender.filter());
                                newFilter && newFilter.filters && modifyFilter(newFilter.filters);
                                if (!isEqual(filter, newFilter)) {
                                    $timeout(function () {
                                        local.read();
                                    }, 250);
                                }
                                odataFilter = newFilter;
                                filter = angular.copy(newFilter);
                            },
                            pageSize: 30,
                            serverPaging: false,
                            serverFiltering: false,
                            serverSorting: false,
                            schema: angular.isUndefined(guid) ? {
                                data: 'value',
                                model: {
                                    id: 'id'
                                }
                            } : {
                                model: {
                                    id: 'id'
                                }
                            },
                            sort: angular.isUndefined(guid) ? {
                                field: 'clientName',
                                dir: 'asc'
                            } : {}
                        });
                        return local;
                    },

                    globalClientOptions: function (options) {
                        return {
                            autoBind: false,
                            filterable: {
                                extra: false,
                                operators: {
                                    string: {
                                        eq: 'Equal to',
                                        ne: 'Not equal',
                                        gt: 'Greater than',
                                        ge: 'Greater than or equal',
                                        lt: 'Less than',
                                        le: 'Less than or equal'
                                    }
                                }
                            },
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: true,
                                checkAll: false,
                                columnManager: true,
                                presetsManager: false,
                                exportManager: false,
                                refresh: true
                            },
                            groupable: true,
                            scrollable: true,
                            actions: [],
                            columns: [
                                {
                                    tipAction: true,
                                    stickyPosition: 1
                                },
                                // COMMON FIELDS
                                {
                                    field: 'clientName',
                                    title: 'Client Name',
                                    width: 300
                                }, {
                                    field: 'id',
                                    title: 'ID',
                                    filterable: false,
                                    width: 130
                                }, {
                                    field: 'sourceSystemCode',
                                    title: 'Source System Code',
                                    hidden: false,
                                    width: 250
                                }, {
                                    field: 'configurationSubType',
                                    title: 'Configuration Sub Type',
                                    hidden: false,
                                    width: 250
                                }
                            ]
                        };
                    },

                    globalClientDataSource: function (guid) {
                        var global = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: CONFIG.SET_OF_URLS.CC_ENDPOINT + '/clients/odata/GlobalClients' +
                                    (angular.isUndefined(guid) ?
                                        '/Search' :
                                        '(' + guid + ')')
                                },
                                parameterMap: function (options, type) {
                                    if (type === 'read') {
                                        options.filter = odataFilter;
                                        var json = commonConfig.fixODataV4FilterParameterMap(options, type);
                                        if (angular.isUndefined(guid)) {
                                            json.term = global.term || '*';
                                            json.searchType = 'Contains';
                                            if (global.searchFields) {
                                                json.searchFields = global.searchFields;
                                            }
                                            json.$top = CONFIG.ccTop || 50;
                                        }
                                        delete json.$count;
                                        delete json.$skip;
                                        delete json.$format;
                                        return json;
                                    }
                                }
                            },
                            change: function (e) {
                                var newFilter = angular.copy(e.sender.filter());
                                newFilter && newFilter.filters && modifyFilter(newFilter.filters);
                                if (!isEqual(filter, newFilter)) {
                                    $timeout(function () {
                                        global.read();
                                    }, 250);
                                }
                                odataFilter = newFilter;
                                filter = angular.copy(newFilter);
                            },
                            pageSize: 30,
                            serverPaging: false,
                            serverFiltering: false,
                            serverSorting: false,
                            schema: angular.isUndefined(guid) ? {
                                data: 'value',
                                model: {
                                    id: 'id'
                                },
                                total: function (response) {
                                    return response.value && response.value.length || 0;
                                }
                            } : {
                                model: {
                                    id: 'id'
                                },
                                total: function (response) {
                                    return response.value && response.value.length || 0;
                                }
                            },
                            sort: angular.isUndefined(guid) ? {
                                field: 'clientName',
                                dir: 'asc'
                            } : {}
                        });

                        return global;
                    }
                };
            }]);
})();
