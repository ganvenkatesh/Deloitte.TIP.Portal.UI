(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-role-report')
        .directive('tipAaUserRoleReport', [function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-role-report/user-role-report.html',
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

                        $scope.moduleSelected = { id: '' };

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
                        var userClientTypes = [
                            {value: 0, text: 'Undefined'},
                            {value: 1, text: 'Global'},
                            {value: 2, text: 'Local'},
                            {value: 3, text: 'SDS'}
                        ];
                        // var provisioningStatuses = [
                        //     {value: 0, text: 'Undefined'},
                        //     {value: 1, text: 'Awaiting Approval'},
                        //     {value: 2, text: 'Rejected'},
                        //     {value: 3, text: 'Invite Sent'},
                        //     {value: 4, text: 'Active'}
                        // ];

                        $scope.buildReport = function () {
                            var filter = [{logic: 'or', filters: []}];
                            $scope.searchActivated = true;

                            if ($scope.moduleSelected.id) {
                                filter[0].filters.push({field: 'moduleId', operator: 'eq', value: null});
                                filter[0].filters.push({field: 'moduleId', operator: 'eq', value: $scope.moduleSelected.id});

                                $scope.userRoleReportDataSource.filter(filter);
                            } else {
                                $scope.userRoleReportDataSource.filter(filter);
                            }
                        };

                        // description for datasource
                        $scope.userRoleReportDataSource = new kendo.data.DataSource({
                            type: 'odata-v4',
                            transport: {
                                read: {
                                    url: endPoints.userRoleReport.get,
                                    beforeSend: function (e, request) {
                                        request.url = request.url.replace(/userStatusDescription\+(eq|ne)\+\'(\d{1})\'/g, 'userStatus+$1+$2');
                                        request.url = request.url.replace(/userTypeDescription\+(eq|ne)\+\'(\d{1})\'/g, 'userType+$1+$2');
                                        request.url = request.url.replace(/assignedToModule\+(eq|ne)\+\'(true|false)\'/g, 'assignedToModule+$1+$2');
                                        request.url = request.url.replace(/tipAdmin\+(eq|ne)\+\'(true|false)\'/g, 'tipAdmin+$1+$2');
                                        request.url = request.url.replace(/userClientTypeDescription\+(eq|ne)\+\'(\d{1})\'/g, 'userClientType+$1+$2');
                                        // request.url = request.url.replace(/provisioningStatusDescription\+(eq|ne)\+\'(\d{1})\'/g, 'provisioningStatus+$1+$2');
                                    }
                                },
                                parameterMap: commonConfig.fixODataV4FilterParameterMap
                            },
                            requestStart: function (data) {
                                var currentGrid = tipGridCollection.get('userRoleReportId');

                                if (data.sender._requestInProgress && currentGrid && currentGrid.wrapper) {
                                    tipLoader.startComponentLoader(angular.element(currentGrid.wrapper[0]).find('.k-grid-content > table'));
                                }
                            },
                            schema: {
                                model: {
                                    id: 'id'
                                }
                            },
                            pageSize: 50,
                            serverPaging: true,
                            serverFiltering: true,
                            serverSorting: false
                        });

                        function correctDate(date) {
                            return date.length > 1 ? date : '0' + date;
                        }

                        var date = new Date();
                        var fileName = 'UserReport_' + date.getFullYear() + correctDate(date.getMonth().toString()) + correctDate(date.getDate().toString()) + '_' +
                            correctDate(date.getHours().toString()) + correctDate(date.getMinutes().toString()) + correctDate(date.getSeconds().toString());

                        // description for options
                        $scope.userRoleReportOptions = {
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
                                    field: 'id',
                                    title: 'Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'userId',
                                    title: 'User Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'userName',
                                    title: 'User Name',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'firstName',
                                    title: 'First Name',
                                    fullSearch: true,
                                    sortable: false,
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
                                    sortable: false,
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
                                    sortable: false,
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
                                    field: 'userStatusDescription',
                                    title: 'User Status',
                                    template: function (dataItem) {
                                        return userStatuses[dataItem.userStatus].text;
                                    },
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'userTypeDescription',
                                    title: 'User Type',
                                    template: function (dataItem) {
                                        return userTypes[dataItem.userType].text;
                                    },
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'isTipAdmin',
                                    title: 'Is Tip Admin',
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'lastLoginOn',
                                    title: 'Last Login On',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'createdOn',
                                    title: 'Created On',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'createdBy',
                                    title: 'Created By',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'createdByName',
                                    title: 'Created By Name',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'lastModifiedOn',
                                    title: 'Last Modified On',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'lastModifiedBy',
                                    title: 'Last Modified By',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'lastModifiedByName',
                                    title: 'Last Modified By Name',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'authorizationChangedOn',
                                    title: 'Authorization Changed On',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'userClientId',
                                    title: 'User Client Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'userClient',
                                    title: 'User Client',
                                    fullSearch: true,
                                    sortable: false,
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
                                    field: 'userClientTypeDescription',
                                    title: 'User Client Type',
                                    template: function (dataItem) {
                                        return dataItem.userClientType ? userClientTypes[dataItem.userClientType].text : '';
                                    },
                                    fullSearch: false,
                                    sortable: false,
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
                                                dataSource: userClientTypes.slice(1)
                                            });
                                        }
                                    },
                                    width: 170
                                }, 
                                // {
                                //     field: 'provisioningStatusDescription',
                                //     title: 'Provisioning Status',
                                //     template: function (dataItem) {
                                //         return dataItem.provisioningStatus ? provisioningStatuses[dataItem.provisioningStatus].text : '';
                                //     },
                                //     fullSearch: false,
                                //     sortable: false,
                                //     filterable: {
                                //         operators: {
                                //             string: {
                                //                 eq: 'Is equal to',
                                //                 neq: 'Is not equal to'
                                //             }
                                //         },
                                //         ui: function (element) {
                                //             element.kendoDropDownList({
                                //                 optionLabel: '- Select Type -',
                                //                 dataTextField: 'text',
                                //                 dataValueField: 'value',
                                //                 dataSource: provisioningStatuses.slice(1)
                                //             });
                                //         }
                                //     },
                                //     width: 170
                                // }, 
                                {
                                    field: 'invitationEmailSent',
                                    title: 'Invitation Email Sent',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'countryCode',
                                    title: 'Country Code',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'department',
                                    title: 'Department',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'title',
                                    title: 'Title',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'office',
                                    title: 'Office',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'moduleId',
                                    title: 'Module Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'moduleName',
                                    title: 'Module Name',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'assignedToModule',
                                    title: 'Assigned To Module',
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'groupId',
                                    title: 'Group Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'groupName',
                                    title: 'Group Name',
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'roleId',
                                    title: 'Role Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: false
                                }, {
                                    field: 'roleName',
                                    title: 'Role Name',
                                    fullSearch: false,
                                    sortable: false,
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
                                    field: 'providerId',
                                    title: 'Provider Id',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: {
                                        extra: true,
                                        operators: {
                                            string: {
                                                eq: 'Is equal to'
                                            }
                                        }
                                    }
                                }, {
                                    field: 'providerName',
                                    title: 'Provider Name',
                                    fullSearch: false,
                                    sortable: false,
                                    filterable: {
                                        extra: true,
                                        operators: {
                                            string: {
                                                eq: 'Is equal to',
                                                contains: 'Contains',
                                            }
                                        }
                                    }
                                }
                            ]
                        };

                        // Setup of default behaviour
                        $scope.isModuleContext = portalNavigation.currentModule.id !== aaId;
                        if ($scope.isModuleContext) {
                            $scope.moduleSelected.id = portalNavigation.currentModule.id;
                            $scope.buildReport();
                        } else {
                            $scope.searchActivated = false;
                            $scope.moduleSelected.id = '';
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
                                placeholder: 'At least one module should be selected',
                                dataTextField: 'name',
                                dataValueField: 'id',
                                valuePrimitive: true,
                                dataBound: function () {
                                    modules = this.dataSource.data();
                                },
                                change: function (){
                                    if($scope.searchActivated) {
                                        $scope.searchActivated = false;
    
                                        if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                                            $scope.$apply();
                                        }
                                    }
                                },
                                dataSource: modules
                            };
                        }
                    }]
            };
        }]);
})();
