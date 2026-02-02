(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage').controller('tip.portal.components.aa.user-manage.non-deloitte-user-create-ctrl', NonDeloitteUserCtrl);

    NonDeloitteUserCtrl.$inject = [
        '$scope',
        '$timeout',
        '$q',
        '$state',
        '$templateRequest',
        'commonConfig',
        'tip.portal.components.aa.api.paginalHttpService',
        'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.handler.errorService',
        'tip.portal.components.aa.event-emitter.eventEmitter',
        'tip.portal.components.aa.api.module-service',
        'tip.portal.components.aa.api.user-service',
        'tipNotification',
        'portalConfig',
        'tip.portal.components.aa.user-manage.rm-roles-ndu',
        'tip.portal.components.aa.current-session.current-session-service',
        'tip.portal.components.aa.service.dirty-checking',
        'tipLoader',
        'tip.portal.components.aa.country-codes.country-codes-service',
        'tipSecurity',
        'localProviderId',
        'CIAMProviderId',
        'restriction-manager-cache',
        'tip.aa.oidc.authService'
    ];

    function NonDeloitteUserCtrl($scope,
                                 $timeout,
                                 $q,
                                 $state,
                                 $templateRequest,
                                 commonConfig,
                                 paginalHttpService,
                                 apiService,
                                 errorService,
                                 eventEmitter,
                                 moduleService,
                                 userService,
                                 tipNotification,
                                 portalConfig,
                                 RMRoles,
                                 currentSession,
                                 dirtyChecking,
                                 tipLoader,
                                 countryCodesService,
                                 tipSecurity,
                                 localProviderId,
                                 CIAMProviderId,
                                 AuthZCache,
                                 authService) {

        $scope.$on('$destroy', function () {
            AuthZCache.removeAll();
        });

        // SETTINGS FOR MANAGE ROLES COMPONENT
        $scope.RMRoles = RMRoles;

        var loadedGroups = {};

        var adminState = portalConfig.getCurrentModuleAdminState();

        $scope.PLATFORM_ADMIN = '98e052a4-b764-4229-8d5c-d0e9f08e4fb3';
        $scope.CURRENT_MODULE = authService.moduleId || portalConfig.getCurrentModuleID();
        $scope.currentSession = currentSession;
        $scope.hasManageProviderPermission = tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.READ_PROVIDER);
        $scope.localProviderId = localProviderId;
        $scope.CIAMProviderId = CIAMProviderId;
        $scope.clientType = 1;
        // AC01 Last step of wizard (Assign Roles) should not be available to NDU
        // - If user is a NDU, but not a TipAdmin, step should be hidden.
        // - If user is a DU, SU or NDU that is TipAdmin, step should be visible.
        $scope.roleAssignAvailable = $scope.currentSession.isTipAdminUser || $scope.currentSession.isInternalUser;

        $scope.assignGroupsRunOptions = {};
        $scope.assignRolesModules = [];
        $scope.clientRules = {};
        $scope.clientRulesPaterns = {};
        $scope.groups = [];
        $scope.nonDeloitteUserDetails = {
            firstName: '',
            lastName: '',
            email: '',
            workPhone: '',
            cellPhone: '',
            countryCode: '',
            office: '',
            department: '',
            title: ''
            ,ciamUser: {
               preferredLanguage: 'en',
               sendEmail: true,
               migrated: true,
               createUserInCiam:true
            }
        };
        $scope.presets = [];
        $scope.selectedGroups = {};
        $scope.selectedModules = [];
        $scope.stepNo = 1;

        init();

        var assignGroupsRunOptionsDefaults = {
            global: false,
            gridClientColumn: false,
            hideModuleSelector: false,
            anyClient: false,
            module: false,
            customFilters: false,
            preselectModuleId: false,
            client: false
        };

        // set up configurations
        $scope.configuration = angular.merge({
            permissionTab: {
                disabled: false
            },
            identityServerClientsTab: {
                disabled: false
            }
        }, $scope.configuration);

        $scope.aaClientSearchConfiguration = {
            searchFormOptions: {
                title: {
                    disabled: true
                },
                searchOptions: {
                    'client': [
                        {label: 'Name', minLength: 3, value: 'name'}
                    ]
                }
            },
            gridOptions: {
                clientActions: {
                    disabled: true
                },
                selectClient: {
                    enabled: true,
                    callback: function (dataItem) {
                        if($scope.hasManageProviderPermission) {
                            resetListOfProviders();
                            $timeout(function() {
                                showListOfProvidersLoader();
                            })
                        }

                        $scope.selectedClient = dataItem;
                        setClientRules();

                        if($scope.hasManageProviderPermission) {
                            setClientProviders();
                        }
                    }
                }
            }
        };

        angular.element('#searchText').focus();
        $scope.disabledFields = {
            userStatus: true
        };

        $scope.clientRulesDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function () {
                        return apiService.clientRules.get + '(' + $scope.selectedClient.id + ')';
                    }
                },
                parameterMap: commonConfig.fixODataV4FilterParameterMap
            },
            error: function (e) {
                if (!e || !e.xhr || e.xhr.status !== 200) {
                    errorService.handle(e);
                }
            },
            schema: {
                model: {
                    id: 'id'
                }
            },
            change: function () {
                var applyClientRulesDefer = $q.defer();

                applyClientRulesDefer.promise.then(function () {
                    var data = $scope.clientRulesDataSource.data()[0];

                    if (data && data.domains) {
                        $scope.clientRules[$scope.selectedClient.id] = data.domains.split(',');
                        $scope.clientRulesPaterns[$scope.selectedClient.id] = data.domains.split(',').map(function (item) {
                            return '\@' + item + '$';
                        }).join('|');
                    }
                });

                applyClientRulesDefer.resolve();
            },
            serverFiltering: true
        });

        function setClientRules(id) {
            $scope.clientRulesDataSource.read();
        }

        $scope.clientSelectedId = '';
        $scope.clientsDataSource = new kendo.data.DataSource({data: []});
        $scope.clientsOptions = {
            dataTextField: 'name',
            dataValueField: 'id',
            valuePrimitive: true,
            dataSource: $scope.clientsDataSource
        };
        $scope.defaultModuleSelectedId = '';

        $scope.continue = goNextStep;
        $scope.getStep = getStep;

        $scope.getUserName = function () {
            if ($scope.nonDeloitteUserDetails.userEmail) {
                return $scope.nonDeloitteUserDetails.userEmail.replace(/\+/g, '');
            } else {
                return '';
            }
        };

        $scope.$on('tipui.search.entityTypes.changed',
            function (event, options) {
                switch (options.selectedEntityTypes) {
                    case 'globalClient':
                        $scope.clientType = 1;
                        break;
                    case 'localClient':
                        $scope.clientType = 2;
                        break;
                    default:
                        $scope.clientType = 1;

                }
                $scope.selectedClient = null;
            });

        $scope.createNonDeloitteUser = function () {
            tipLoader.start();
            if (!$scope.nonDeloitteUserCreateValidation.validate() || !$scope.validatePhoneNumbers()) {
                tipLoader.stop();
                return;
            }

            var authStatements = [];

            $scope.assignRolesModules.forEach(function (moduleData) {
                if (moduleData.roles) {
                    moduleData.roles.forEach(function (role) {
                        authStatements.push(role.authStatement);
                    });
                }
            });

            var user = {
                userName: $scope.nonDeloitteUserDetails.userEmail.replace(/\+/g, ''),
                firstName: $scope.nonDeloitteUserDetails.firstName,
                lastName: $scope.nonDeloitteUserDetails.lastName,
                email: $scope.nonDeloitteUserDetails.userEmail,
                client: $scope.selectedClient.id,
                clientType: $scope.clientType,
                workPhone: $scope.nonDeloitteUserDetails.workPhone,
                cellPhone: $scope.nonDeloitteUserDetails.cellPhone,
                countryCode: $scope.nonDeloitteUserDetails.countryCode || '',
                office: $scope.nonDeloitteUserDetails.office || '',
                department: $scope.nonDeloitteUserDetails.department || '',
                title: $scope.nonDeloitteUserDetails.title || '',
                //postRegisterRedirectClient: $scope.clientSelectedId,
                postRegistrationModuleId: $scope.selectedDefaultModule !== '' ? $scope.selectedDefaultModule : null,

                authStatements: authStatements.filter(function (authStatement) {
                    return !authStatement.tipGroupId;
                }).map(function (authStatement) {
                    var result;

                    if (!authStatement.tipSecurableSet || !authStatement.tipSecurableSet.items) {
                        authStatement.tipSecurableSet = {
                            items: []
                        };
                    }

                    result = {
                        tipUserId: null,
                        tipGroupId: authStatement.tipGroupId,
                        tipRoleId: authStatement.tipRoleId,
                        tipModuleId: authStatement.tipModuleId,
                        tipSecurableSet: {
                            items: authStatement.tipSecurableSet.items.map(function (item) {
                                return {
                                    ids: item.ids,
                                    typeId: item.typeId
                                };
                            })
                        },
                        tipRole: {
                            id: authStatement.tipRole.id,
                            name: authStatement.tipRole.name
                        }
                    };

                    if (!result.tipSecurableSet.items.length) {
                        result.tipSecurableSet = null;
                    }

                    return result;
                }),
                modules: $scope.selectedModules.map(function (item) {
                    return {id: item.id};
                }),
                groups: $scope.groups.map(function (item) {
                    return {id: item.id};
                })
                ,ciamUser: $scope.nonDeloitteUserDetails.ciamUser
            };

            $scope.createNonDeloitteUserInProgress = true;

            if ($scope.hasManageProviderPermission) {
                user.providerId = $scope.provider.selectedProvider.providerId;
            }

            if (user.providerId.toLowerCase() != $scope.CIAMProviderId.toLowerCase()|| !user.ciamUser) {
               user.ciamUser = {};
            }

            userService.createNonDeloitteUser(user).then(function (result) {
                $scope.resetAllStates();

                $timeout(function () {
                    $scope.nonDeloitteUserCreateValidation.reset();
                    //$scope.nonDeloitteWorkPhoneValidation.reset();
                    //$scope.nonDeloitteCellPhoneValidation.reset();
                });
                if ($scope.PLATFORM_ADMIN === $scope.CURRENT_MODULE) {
                    $scope.selectedDefaultModule = '';
                    $scope.selectedModules = [];
                }
                // show success message
                tipNotification.showToasterMessage(user.lastName + ' has been successfully added', 'success');
                var stepNo = 1;

                if ($scope.hasManageProviderPermission) {
                    providers.forEach(function (item) {
                        if (item.providerId === localProviderId) {
                            $scope.provider.selectedProvider = item;
                        }
                    });
                }

                $scope.continue(stepNo);
                $scope.clearSelectedRadioButtons();
                $scope.selectedClient = {};
                $scope.nonDeloitteUserDetails = {
                    firstName: '',
                    lastName: '',
                    email: '',
                    workPhone: '',
                    cellPhone: '',
                    countryCode: '',
                    office: '',
                    department: '',
                    title: ''
                    ,ciamUser: {
                       preferredLanguage: 'en',
                       sendEmail: true,
                       migrated: true,
                       createUserInCiam:true
                    }
                };

                $scope.phones = {
                    workPhoneNumber: '',
                    selectedWorkRegionCode: '',
                    cellPhoneNumber: '',
                    selectedCellRegionCode: ''
                };
            }).catch(function (e) {
                errorService.handle(e);
            }).finally(function () {
                $scope.createNonDeloitteUserInProgress = false;
                tipLoader.stop();
            });
        };

        $scope.resetAllStates = function () {
            dirtyChecking.unbind();
            init();
            // clean all data from datasource
            $scope.clientsDataSource.data().empty();
            $scope.clientSelectedId = '';

            // reset provider info
            $scope.selectedUserType = $scope.userTypes.FEDERATED;
            $scope.userTypeChange($scope.userTypes.FEDERATED);

            initModules();
        };

        // get modules
        moduleService.getAll().then(function (data) {
            $scope.modules = data.value;

            // initialize modules
            initModules();
        });

        $scope.modulesOptions = {
            placeholder: 'Loading ...',
            dataSource: []
        };

        $scope.goToNonDeloitteUsers = function () {
            $state.go(adminState + '.aa.non-deloitte-user-search');
        };

        $scope.assignGroups = function (options) {
            options = options || {global: true, gridClientColumn: true, hideModuleSelector: true};
            _.extend($scope.assignGroupsRunOptions, assignGroupsRunOptionsDefaults, options);

            // Add new button should open Add Group popup where table displays only Global Client groups
            // (can be filtered on backend based on actor access level, Global Non-Client are not available on UI)
            $scope.assignGroupsRunOptions.customFilters = {
                logic: 'and',
                filters: [{
                    field: 'moduleId',
                    operator: 'eq',
                    value: null
                }, { // for NDU we allow only Global Client groups to be assigned
                    field: 'clients/any()',
                    operator: 'eq', // Global Non-Client are not available on UI
                    value: {
                        toString: function () {
                            return 'true';
                        }
                    }
                }]
            };
            $scope.assignGroupsRunOptions.client = {
                clientId: $scope.selectedClient.id,
                clientName: $scope.selectedClient.clientName
            };

            $scope.assignGroupsWindow.center();
            $scope.assignGroupsWindow.open();
        };

        // called from Popup
        $scope.updateGroupsByModule = function (selectedModule, groups) {
            if (selectedModule) {
                $scope.groups = $scope.groups.filter(function (item) {
                    return item.module.id !== selectedModule.id;
                });
            } else {
                $scope.groups = $scope.groups.filter(function (item) {
                    return item.moduleId;
                });
            }

            $scope.groups = _.uniqBy(groups.concat($scope.groups), 'id').sort(function (a, b) {
                if (a.moduleId && b.moduleId && (a.module.name.toLowerCase() > b.module.name.toLowerCase())) {
                    return 1;
                }
                if (a.moduleId && b.moduleId && (a.module.name.toLowerCase() < b.module.name.toLowerCase())) {
                    return -1;
                }
                if (a.name.toLowerCase() > b.name.toLowerCase()) {
                    return 1;
                }
                if (a.name.toLowerCase() < b.name.toLowerCase()) {
                    return -1;
                }
            });

            //clean selectedGroups
            for (var groupId in $scope.selectedGroups) {
                delete $scope.selectedGroups[groupId];
            }

            var filterIds = [];
            $scope.groups.forEach(function (group) {
                $scope.selectedGroups[group.id] = group;
                if (!loadedGroups[group.id]) {
                    loadedGroups[group.id] = true;
                    filterIds.push(group.id);
                }
            });

            if (filterIds.length) {
                var urls = generateUrl(apiService.authstatements.get + '?$expand=tipRole,tipGroup', filterIds);
                paginalHttpService.getAll(urls).then(function (response) {
                        var data_key;
                        if (response[0].hasOwnProperty('Total')) {
                            data_key = 'DataPage';
                        } else {
                            data_key = 'value';
                        }
                        response.forEach(function (resp) {
                            resp[data_key].forEach(function (role) {
                                $scope.authStatementsDataSource.add(role);
                            });
                        });
                        fillInheritedGroups();
                    },
                    function (e) {
                        errorService.handle(e);
                    });
            } else {
                fillInheritedGroups();
            }
        };

        $scope.assignGroupsClose = function () {
            $scope.assignGroupsWindow.close();
        };

        $scope.removeGroup = function (groupId) {
            $scope.groups = $scope.groups.filter(function (item) {
                return item.id !== groupId;
            });

            delete $scope.selectedGroups[groupId];
            updateListOfRoles();
        };

        // auth statements datasource
        $scope.authStatementsDataSource = new kendo.data.DataSource({
            data: [],
            schema: {
                model: {
                    id: 'id'
                },
                total: function (response) {
                    return response.value.length;
                }
            },
            change: function () {
                fillInheritedGroups();
            },
            serverFiltering: true
        });

        function fillInheritedGroups() {
            var listRoles = $scope.authStatementsDataSource.data();
            var listOfModuleIds = $scope.assignRolesModules.map(function (item) {
                return item.module.id;
            });

            // remove all inheritedRoles
            $scope.assignRolesModules.forEach(function (item) {
                item.inheritedRoles = [];
            });

            listRoles.forEach(function (item) {
                // adding of lack modules
                if (listOfModuleIds.indexOf(item.tipModuleId) === -1) {
                    var module = $scope.modules.filter(function (module) {
                        return module.id === item.tipModuleId;
                    })[0];

                    $scope.assignRolesModules.push({
                        moduleId: module ? module.id : null,
                        module: module ? module : null,
                        roles: [],
                        groups: $scope.groups.filter(function (group) {
                            return !group.module || (group.module.id && module ? group.module.id === module.id : false);
                        }),
                        inheritedRoles: []
                    });

                    listOfModuleIds.push(module.id);
                }

                $scope.assignRolesModules.forEach(function (assignRolesModule) {
                    if (assignRolesModule.module.id === item.tipModuleId && !_.find(assignRolesModule.inheritedRoles, function (r) {
                            return r.id === item.tipRole.id && r.group.id === item.tipGroup.id;
                        })) {
                        assignRolesModule.inheritedRoles.push({
                            id: item.tipRole.id,
                            name: item.tipRole.name,
                            group: item.tipGroup
                        });
                    }
                });
            });

            // sort items
            $scope.assignRolesModules.forEach(function (assignRolesModule) {
                assignRolesModule.inheritedRoles = assignRolesModule.inheritedRoles.sort(sortFunction);

                function sortFunction(a, b) {
                    if (a.name.toLowerCase() > b.name.toLowerCase()) {
                        return 1;
                    }
                    if (a.name.toLowerCase() < b.name.toLowerCase()) {
                        return -1;
                    }
                    if (a.group.name.toLowerCase() > b.group.name.toLowerCase()) {
                        return 1;
                    }
                    if (a.group.name.toLowerCase() < b.group.name.toLowerCase()) {
                        return -1;
                    }
                }
            });
        }

        $scope.nonDeloitteWorkPhoneValidation = {};
        $scope.nonDeloitteCellPhoneValidation = {};
        $scope.phones = {
            workPhoneNumber: '',
            selectedWorkRegionCode: '',
            cellPhoneNumber: '',
            selectedCellRegionCode: ''
        };
        var countryCodes = countryCodesService.getCountryCodes();

        function getCountryCodeString(countryCode, region) {
            return countryCode + ' +' + region;
        }

        $scope.keyPressPhone = function (event) {
            if (event) {
                var key = event.keyCode || event.which;
                if (!/[0-9]/.test(String.fromCharCode(key))) {
                    event.preventDefault();
                }
            }
        };
        $scope.validatePhoneNumbers = function () {
            var workPhoneResult = !$scope.phones.workPhoneNumber ||
                $scope.nonDeloitteWorkPhoneValidation.validate() && $scope.phones.selectedWorkRegionCode;
            var cellPhoneResult = !$scope.phones.cellPhoneNumber ||
                $scope.nonDeloitteCellPhoneValidation.validate() && $scope.phones.selectedCellRegionCode;
            return !!(workPhoneResult && cellPhoneResult);
        };

        // for work phone
        $scope.workCountryCodesOptions = {
            dataValueField: 'id',
            dataTextField: 'name',
            dataSource: {
                data: countryCodes.map(function (item) {
                    return {id: item.id, name: item.name};
                })
            },
            change: function () {
                $scope.setWorkPhoneNumber();
            }
        };
        $scope.setWorkPhoneNumber = function () {
            if (!$scope.nonDeloitteUserDetails) {
                return;
            }
            $scope.nonDeloitteUserDetails.workPhone = '';
            if ($scope.phones.selectedWorkRegionCode) {
                $scope.nonDeloitteUserDetails.workPhone += $scope.phones.selectedWorkRegionCode.name.split(' ')[1];
            }
            if (/^\d+$/.test($scope.phones.workPhoneNumber)) {
                $scope.nonDeloitteUserDetails.workPhone += $scope.phones.workPhoneNumber;
            }

            if (!$scope.phones.workPhoneNumber) {
                $scope.nonDeloitteUserDetails.workPhone = '';
            }
        };
        // for cell phone
        $scope.cellCountryCodesOptions = {
            dataValueField: 'id',
            dataTextField: 'name',
            dataSource: {
                data: countryCodes.map(function (item) {
                    return {id: item.id, name: item.name};
                })
            },
            change: function () {
                $scope.setCellPhoneNumber();
            }
        };
        $scope.setCellPhoneNumber = function () {
            if (!$scope.nonDeloitteUserDetails) {
                return;
            }
            $scope.nonDeloitteUserDetails.cellPhone = '';
            if ($scope.phones.selectedCellRegionCode) {
                $scope.nonDeloitteUserDetails.cellPhone += $scope.phones.selectedCellRegionCode.name.split(' ')[1];
            }
            if (/^\d+$/.test($scope.phones.cellPhoneNumber)) {
                $scope.nonDeloitteUserDetails.cellPhone += $scope.phones.cellPhoneNumber;
            }

            if (!$scope.phones.cellPhoneNumber) {
                $scope.nonDeloitteUserDetails.cellPhone = '';
            }
        };

        var providers = [];
        $scope.provider = {
            languageOptions: countryCodesService.getCiamLanguageOptions()
        };
        var providerDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: apiService.providers.get
                }
            },
            schema: {
                data: function (response) {
                    response.value.forEach(function (item) {
                        if (item.providerId === localProviderId) {
                            $scope.provider.selectedProvider = item;
                        }
                    });

                    providers = response.value;

                    return response.value;
                }
            },
            sort: {field: 'name', dir: 'asc'}
        });

        if (!$scope.hasManageProviderPermission) {
            providerDataSource = new kendo.data.DataSource({data: []});
        }

        $scope.userTypes = {
            AA: 1,
            FEDERATED: 2
        };
        $scope.userTypeChange = function (userType) {
            $scope.selectedUserType = userType;
            var data = [];

            providers
                .filter(function (provider){
                    return $scope.listOfAssignedProviders.length ? $scope.listOfAssignedProviders[provider.providerId] : true;
                })
                .map(function (provider){
                    if ($scope.listOfAssignedProviders[provider.providerId]){
                        provider.disabled = !$scope.listOfAssignedProviders[provider.providerId].enabled;
                        provider.isDefault = $scope.listOfAssignedProviders[provider.providerId].isDefault;
                    }

                    if(provider.isDefault) {
                        $scope.provider.selectedProvider = provider;
                    }

                    return provider;
                })
                .forEach(function (provider) {
                    if (userType === $scope.userTypes.AA && provider.providerId === localProviderId) {
                        data.push(provider);
                    } else if (userType === $scope.userTypes.FEDERATED && provider.providerId !== localProviderId) {
                        data.push(provider);
                    }
                });

            if (!data.some(function (item) {
                    return item.providerId === $scope.provider.selectedProvider.providerId
                })) {
                $scope.provider.selectedProvider = data[0];
            }

            $scope.providerOptions.dataSource = new kendo.data.DataSource({data: data});
        };
        $q.all([providerDataSource.read()]).then(function () {
            $scope.userTypeChange($scope.userTypes.FEDERATED);
        });

        $scope.providerOptions = {
            placeholder: 'Select Provider ...',
            dataTextField: 'caption',
            dataValueField: 'providerId',
            template: function(item) {
                if(item.isDefault){
                    return '<span style="font-weight: bold;">' + item.caption + '</span>';
                }else if(item.disabled){
                    return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
                }else {
                    return '<span>' + item.caption + '</span>';
                }
            },
            valueTemplate: function(item) {
                if(item.isDefault){
                    return '<span style="font-weight: bold;">' + item.caption + '</span>';
                }else if(item.disabled){
                    return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
                }else {
                    return '<span>' + item.caption + '</span>';
                }
            },
            dataSource: new kendo.data.DataSource({data: []})
        };

        // assigned providers to client functionality
        var clientProvidersDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function () {
                        return apiService.clientProviders.get + '(clientId=' + $scope.selectedClient.id + ',clientType=' + $scope.clientType + ')';
                    }
                },
                parameterMap: commonConfig.fixODataV4FilterParameterMap
            },
            error: function (e) {
                if (!e || !e.xhr || e.xhr.status !== 200) {
                    errorService.handle(e);
                }
            },
            schema: {
                model: {
                    id: 'id'
                }
            },
            serverFiltering: true
        });
        $scope.listOfAssignedProviders = {
            length: 0
        };
        function showListOfProvidersLoader() {
            $scope.showingListOfProvidersLoader = true;
            $('.provider-list .k-i-arrow-s').addClass('k-loading');
        }
        function resetListOfProviders() {
            $scope.providerOptions.dataSource = new kendo.data.DataSource({ data: [] });
        }
        function setClientProviders() {
            $q.all([clientProvidersDataSource.read()]).then(function(){
                $scope.listOfAssignedProviders = {
                    length: clientProvidersDataSource.data().length
                };
                clientProvidersDataSource.data().forEach(function(item) {
                    $scope.listOfAssignedProviders[item.providerId] = item;
                });
                $scope.userTypeChange($scope.userTypes.FEDERATED);
                $scope.showingListOfProvidersLoader = false;
            });
        }

        function init() {
            var newGroupTemplate = '';
            $templateRequest('tip.portal/components/tip.aa.components/user-manage/assign-groups-popup/assign-groups.html').then(function (template) {
                newGroupTemplate = template;
                $scope.assignGroupsWindow.refresh();
            });
            $scope.assignGroupsOptions = {
                minWidth: '1100px',
                maxWidth: '1100px',
                visible: false,
                content: {
                    template: function () {
                        return newGroupTemplate;
                    }
                },
                open: function () {
                    eventEmitter.emit('assign-groups-popup:open');
                },
                title: false,
                draggable: false,
                modal: true
            };
            dirtyChecking.bind($scope, hasChanges);
        }

        function goNextStep(step) {
            switch (step) {
                case 1:
                    break;
                case 2:
                    break;
                case 3: // withard restart works in resetAllStates method
                    break;
                case 4:
                    if (!$scope.nonDeloitteUserCreateValidation.validate() || !$scope.validatePhoneNumbers()) {
                        return;
                    }
                    break;
                case 5:
                    break;
                case 6:
                    if (!$scope.roleAssignAvailable) {
                        return;
                    }

                    updateListOfRoles();

                    break;
            }

            $scope.stepNo = step;
        }

        function getStep(stepNo) {
            return stepNo + 1 + Number($scope.PLATFORM_ADMIN !== $scope.CURRENT_MODULE);
        }

        function updateListOfRoles() {
            var assignRoles = [];
            var moduleIds = [];

            if ($scope.assignRolesModules) {
                moduleIds = $scope.assignRolesModules.map(function (item) {
                    return item.module.id;
                });
                $scope.assignRolesModules.forEach(function (moduleData) {
                    assignRoles.push({
                        module: moduleData.module,
                        roles: moduleData.roles
                    });
                });
            }

            moduleIds = moduleIds.concat($scope.selectedModules.map(function (item) {
                return item.id;
            }));

            $scope.assignRolesModules = [];

            $scope.modules.filter(function (item) {
                return moduleIds.indexOf(item.id) > -1;
            }).forEach(function (selectedModule) {
                var assignRole = assignRoles.filter(function (item) {
                    return item.module.id === selectedModule.id;
                })[0];
                var item = {
                    module: selectedModule,
                    groups: $scope.groups.filter(function (group) {
                        return group.module && group.module.id === selectedModule.id;
                    }),
                    inheritedRoles: []
                };

                if (assignRole) {
                    item.roles = assignRole.roles;
                }

                $scope.assignRolesModules.push(item);
            });

            initInheritedRoles();
        }

        function initClients() {
            var ids = $scope.selectedModules.map(function (item) {
                return item.id;
            });

            if (ids && ids.length) {
                var dataSource = new kendo.data.DataSource({
                    data: $scope.selectedModules
                });
                $scope.defaultModule.setDataSource(dataSource);
                // get list of clients
                moduleService.getClientsByModules(ids).then(function (data) {
                    // remove all data
                    // save selected value
                    var clientSelectedId = $scope.clientSelectedId;

                    // clean all data from datasource
                    $scope.clientsDataSource.data().empty();

                    // add new data items
                    _.flatten(data.value.map(function (item) {
                        return item.tipModuleClients;
                    })).forEach(function (item) {
                        $scope.clientsDataSource.add({
                            id: item.clientId,
                            moduleId: item.module.id,
                            name: item.clientId + '(' + item.module.name + ')'
                        });
                    });

                    // select value
                    $scope.clientSelectedId = clientSelectedId;
                }).catch(function (e) {
                    errorService.handle(e);
                });

                // update list of groups
                $scope.groups = $scope.groups.filter(function (item) {
                    return !item.moduleId || ids.indexOf(item.module.id) > -1;
                });

                for (var groupId in $scope.selectedGroups) {
                    if (ids.indexOf($scope.selectedGroups[groupId].moduleId) === -1) {
                        delete $scope.selectedGroups[groupId];
                    }
                }
            } else {
                // clean all data from datasource
                $scope.clientsDataSource.data().empty();
                //defaultModule is binding of kendo component in template
                $scope.defaultModule.dataSource.data().empty();
                $scope.defaultModule.refresh();
                $scope.clientSelectedId = '';

                $scope.groups = [];

                $scope.selectedGroups = {};
            }
        }

        $scope.countryOptions = {
            placeholder: 'Select Country ...',
            filter: "contains",
            dataTextField: 'name',
            dataValueField: 'alpha2',
            valuePrimitive: true,
            valueTemplate: '<span>#:data.alpha2#</span> - <span>#:data.name#</span>',
            template: '<span>#:data.alpha2#</span> - <span>#:data.name#</span>',
            dataSource: {
                type: 'odata-v4',
                serverFiltering: true,
                transport: {
                    read: {
                        url: apiService.ccCountries.get
                    },
                    parameterMap: function (options, type) {
                        if (options.filter && options.filter.filters[0]) {
                            options.filter.logic = 'or';
                            options.filter.filters[1] = angular.copy(options.filter.filters[0]);
                            options.filter.filters[1].field = 'alpha2';
                        }
                        var json = commonConfig.fixODataV4FilterParameterMap(options, type);

                        json.$top = 1000;
                        delete json.$count;
                        delete json.$skip;
                        return json;
                    },
                    schema: {
                        data: 'value',
                        model: {
                            id: 'id'
                        },
                        total: function (response) {
                            return response.value && response.value.length || 0;
                        }
                    }
                },
                error: function (e) {
                    errorService.handle(e);
                }
            }
        };

        function hasChanges() {
            return !_.isEmpty($scope.selectedClient);
        }

        // initialize modules
        function initModules() {

            $scope.selectedModules = [];
            if ($scope.PLATFORM_ADMIN !== $scope.CURRENT_MODULE) {
                var currentModule = _.find($scope.modules, function (module) {
                    return module.id === $scope.CURRENT_MODULE;
                });
                $scope.selectedModules.push({id: currentModule.id, name: currentModule.name});
                $scope.selectedDefaultModule = currentModule.id;
            }
            $scope.modulesOptions = {
                placeholder: 'Select Modules ...',
                dataTextField: 'name',
                dataValueField: 'id',
                dataSource: $scope.modules.map(function (item) {
                    return {id: item.id, name: item.name};
                }),
                change: function () {
                    initClients();
                },
                dataBound: function (e) {

                }
            };

            $scope.defaultModuleOptions = {
                dataTextField: 'name',
                dataValueField: 'id',
                valuePrimitive: true,
                dataSource: {
                    data: $scope.selectedModules
                },
                dataBound: function (e) {
                    this.select(0);
                    $scope.selectedDefaultModule = this.value();
                }
            };

        }

        function initInheritedRoles() {
            $scope.groups.reduce(function (prev, current) {
                prev.push(current.id);
                return prev.concat(current.parentIds.slice(0));
            }, []).filter(function (item, i, self) {
                return self.indexOf(item) === i;
            }).forEach(function (id) {
                if (!loadedGroups[id]) {
                    loadedGroups[id] = true;
                }
            });

            fillInheritedGroups();

            if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                $scope.$apply();
            }
        }

        function generateUrl(url, ids, filter) {
            function _gFilter(ids) {
                return _.map(ids, function (id) {
                    return 'tipGroupId+eq+' + id;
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

            var full_length = current_length + (ids_l * ('tipGroupId+eq++or+'.length + ids[0].length) - '+or+'.length);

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
