(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-reporting')
        .directive('tipAaUserReporting', [function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-reporting/user-reporting.html',
                scope: {},
                controller: [
                    '$scope',
                    'commonConfig',
                    'tip.portal.components.aa.end-point.end-point-service',
                    'tip.portal.components.common-error-handling.service',
                    'aaId',
                    'portalNavigation',
                    'User',
                    'tipLoader',
                    'tipGridCollection',
                    function (
                        $scope,
                        commonConfig,
                        endPoints,
                        errorHandler,
                        aaId,
                        portalNavigation,
                        UserProfile,
                        tipLoader,
                        tipGridCollection) {

                        $scope.moduleSelected = {ids: []};

                        var userTypes = [
                            {value: 0, text: 'Undefined'},
                            {value: 1, text: 'Delotte'},
                            {value: 2, text: 'non-Deloitte'},
                            {value: 3, text: 'Service'}
                        ];
                        var userStatuses = [
                            {value: 0, text: 'Undefined'},
                            {value: 1, text: 'Enabled'},
                            {value: 2, text: 'Disabled'},
                            {value: 3, text: 'Deleted'}
                        ];

                        $scope.buildReport = function () {
                            var filter = [{logic: 'or', filters: []}];
                            $scope.searchActivated = true;

                            if ($scope.moduleSelected.ids.length) {
                                filter[0].filters.push({field: 'moduleId', operator: 'eq', value: null});
                                $scope.moduleSelected.ids.forEach(function (id) {
                                    filter[0].filters.push({field: 'moduleId', operator: 'eq', value: id});
                                });

                                $scope.userReportingDataSource.filter(filter);
                            } else {
                                $scope.userReportingDataSource.filter(filter);
                            }
                        };

                        // description for datasource
                        $scope.userReportingDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: endPoints.userReport.get,
                                    beforeSend: function (e, request) {
                                        request.url = request.url.replace(/userStatusDescription\+(eq|ne)\+\'(\d{1})\'/g, 'userStatus+$1+$2');
                                        request.url = request.url.replace(/userTypeDescription\+(eq|ne)\+\'(\d{1})\'/g, 'userType+$1+$2');
                                        request.url = request.url.replace(/assignedToModule\+(eq|ne)\+\'(true|false)\'/g, 'assignedToModule+$1+$2');
                                        request.url = request.url.replace(/tipAdmin\+(eq|ne)\+\'(true|false)\'/g, 'tipAdmin+$1+$2');
                                    }
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            requestStart: function (data) {
                                var currentGrid = tipGridCollection.get('userReportingId');

                                if (data.sender._requestInProgress && currentGrid && currentGrid.wrapper) {
                                    tipLoader.startComponentLoader(angular.element(currentGrid.wrapper[0]).find('.k-grid-content > table'));
                                }
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            sort: [
                                // sort by "email" in ascending order and then by "moduleName" in ascending order
                                {field: 'email', dir: 'asc'},
                                {field: 'moduleName', dir: 'asc'}
                            ],
                            pageSize: 50,
                            serverPaging: true,
                            serverFiltering: true,
                            serverSorting: true
                        });

                        function correctDate(date) {
                            return date.length > 1 ? date : '0' + date;
                        }

                        var date = new Date();
                        var fileName = 'UserReport_' + date.getFullYear() + correctDate(date.getMonth().toString()) + correctDate(date.getDate().toString()) + '_' +
                            correctDate(date.getHours().toString()) + correctDate(date.getMinutes().toString()) + correctDate(date.getSeconds().toString());

                        // description for options
                        $scope.userReportingOptions = {
                            export: {
                                defaults: {
                                    excel: true,
                                    pdf: false
                                }
                            },
                            excel: {
                                fileName: fileName + '.xlsx',
                                filterable: true,
                                allPages: true
                            },
                            autoBind: false,
                            scrollable: true,
                            groupable: false,
                            pageable: {
                                pageSizes: [50, 100],
                                pageSize: 50
                            },
                            toolbarButtons: {
                                treeView: false,
                                filterFavorites: false,
                                lockAll: false,
                                mostRecent: false,
                                checkAll: false,
                                columnManager: true,
                                presetsManager: false,
                                exportManager: true,
                                refresh: false
                            },
                            columns: [
                                {
                                    field: 'firstName',
                                    title: 'First Name',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'lastName',
                                    title: 'Last Name',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'email',
                                    title: 'Email',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with'
                                            }
                                        }
                                    },
                                    width: 250
                                }, {
                                    field: 'userTypeDescription',
                                    title: 'User Type',
                                    template: function (dataItem) {
                                        return userTypes[dataItem.userType].text;
                                    },
                                    fullSearch: false,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Type -',
                                                dataTextField: 'text',
                                                dataValueField: 'value',
                                                dataSource: userTypes.slice(1)
                                            });
                                        }
                                    },
                                    width: 120
                                }, {
                                    field: 'userClient',
                                    title: 'User Client',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    },
                                    width: 250
                                }, {
                                    field: 'tipAdmin',
                                    title: 'TipAdmin',
                                    fullSearch: false,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Value -',
                                                dataSource: [{value: 'true', text: 'True'}, {
                                                    value: 'false',
                                                    text: 'False'
                                                }],
                                                dataTextField: 'text',
                                                dataValueField: 'value'
                                            });
                                        }
                                    },
                                    width: 120
                                }, {
                                    field: 'userStatusDescription',
                                    title: 'User Status',
                                    template: function (dataItem) {
                                        return userStatuses[dataItem.userStatus].text;
                                    },
                                    fullSearch: false,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Status -',
                                                dataSource: userStatuses.slice(1), // remove Undefined type from filter
                                                dataTextField: 'text',
                                                dataValueField: 'value'
                                            });
                                        }
                                    },
                                    width: 140
                                }, {
                                    field: 'moduleName',
                                    title: 'Module',
                                    fullSearch: false,
                                    sortable: true,
                                    filterable: false
                                }, {
                                    field: 'assignedToModule',
                                    title: 'User Assigned to the Module',
                                    fullSearch: false,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to'
                                            }
                                        },
                                        ui: function (element) {
                                            element.kendoDropDownList({
                                                optionLabel: '- Select Value -',
                                                dataSource: [{value: 'true', text: 'True'}, {
                                                    value: 'false',
                                                    text: 'False'
                                                }],
                                                dataTextField: 'text',
                                                dataValueField: 'value'
                                            });
                                        }
                                    },
                                    width: 250
                                }, {
                                    field: 'roleName',
                                    title: 'Role Name',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'groupName',
                                    title: 'Group Name',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'groupClient',
                                    title: 'Group Client',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'restrictionType',
                                    title: 'Restriction Type',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'restrictionName',
                                    title: 'Restriction Name',
                                    fullSearch: true,
                                    sortable: true,
                                    filterable: {
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                neq: 'Is not equal to',
                                                contains: 'Contains',
                                                doesnotcontain: 'Does not contains',
                                                startswith: 'Starts with',
                                                isnull: 'Is empty',
                                                isnotnull: 'Is not empty'
                                            }
                                        }
                                    }
                                }
                            ]
                        };

                        // Setup of default behaviour
                        $scope.isModuleContext = portalNavigation.currentModule.id !== aaId;
                        if ($scope.isModuleContext) {
                            $scope.moduleSelected.ids = [portalNavigation.currentModule.id];
                            $scope.buildReport();
                        } else {
                            $scope.searchActivated = false;
                            $scope.moduleSelected.ids = [];
                            var modules;
                            if (UserProfile.profile) {
                                modules = UserProfile.profile.modules;
                            } else {
                                modules = {
                                    transport: {
                                        read: function (options) {
                                            UserProfile.getProfile().then(function (result) {
                                                options.success(result.modules);
                                            }).catch(function (e) {
                                                var sanitizedRespond = errorHandler.sanitizeJSON(e);
                                                options.error(sanitizedRespond);
                                            });
                                        }
                                    }
                                };
                            }
                            $scope.moduleOptions = {
                                placeholder: 'If no modules are selected, all modules are included in the report',
                                dataTextField: 'name',
                                dataValueField: 'id',
                                valuePrimitive: true,
                                dataBound: function () {
                                    modules = this.dataSource.data();
                                },
                                dataSource: modules
                            };
                        }
                    }]
            };
        }]);
})();
