(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage').controller('tip.portal.components.aa.user-manage.non-deloitte-user-ctrl', NonDeloitteUserCtrl);

    NonDeloitteUserCtrl.$inject = [
        'tip.portal.components.aa.user-manage.base-user-init-factory',
        '$scope',
        '$state',
        '$q',
        '$templateRequest',
        'tipDialogFactory',
        'commonConfig',
        'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.api.user-service',
        'tip.portal.components.aa.handler.errorService',
        'tipNotification',
        'portalConfig',
        'tip.portal.components.aa.user-manage.rm-roles-ndu',
        'tip.portal.components.aa.service.dirty-checking',
        'portalConfigManager',
        'tip.portal.components.aa.country-codes.country-codes-service',
        '$timeout',
        'tip.portal.components.aa.event-emitter.eventEmitter',
        'localProviderId',
        'CIAMProviderId',
        'tipSecurity',
        'restriction-manager-cache',
        'tipLoader'
    ];

    function NonDeloitteUserCtrl(baseUserInitFactory,
                                 $scope,
                                 $state,
                                 $q,
                                 $templateRequest,
                                 tipDialogFactory,
                                 commonConfig,
                                 apiService,
                                 userService,
                                 errorService,
                                 tipNotification,
                                 portalConfig,
                                 RMRoles,
                                 dirtyChecking,
                                 portalConfigManager,
                                 countryCodesService,
                                 $timeout,
                                 eventEmitter,
                                 localProviderId,
                                 CIAMProviderId,
                                 tipSecurity,
                                 AuthZCache,
                                 tipLoader
                                ) {

        $scope.$on('$destroy', function () {
            AuthZCache.removeAll();
        });

        baseUserInitFactory.call(this, $scope, RMRoles);

        $scope.hasManageProviderPermission = tipSecurity.checkPermissions(tipSecurity.PERMISSION_SET.READ_PROVIDER);

        var adminState = portalConfig.getCurrentModuleAdminState();
        var self = this;
        var stateParams = $state.params;
        $scope.isTipAdmin = portalConfigManager.fullAccess;
        $scope.isLocalProvider = true;
        
        $scope.nonDeloitteUserEditValidation = {};
        $scope.nonDeloitteWorkPhoneValidation = {};
        $scope.nonDeloitteCellPhoneValidation = {};

        $scope.nonDeloitteUserGuid = stateParams.guid;
        $scope.isUserLoaded = false;
        
        $scope.configuration = angular.merge({
            history: {
                disabled: false
            },
            sendUserinvite: {
                disabled: false
            },
            resetUserPassword: {
                disabled: false
            },
            userStatus: {
                disabled: false
            }
            // ,
            // provisioningStatus: {
            //     disabled: false
            // }
        }, $scope.configuration);

        $scope.disabledActions = true;
        $scope.countryCodeEdited = false;

        var moduleDefer = $q.defer();
        var userDefer = $q.defer();
        var initModulesDefer = $q.defer();

        self.latestState = {};
        
        // waiting for modules and user data
        $q.all([moduleDefer.promise, userDefer.promise]).then(function () {
            //initialize Auth statements
            self.setUserId($scope.userDetails.tipUserId || $scope.userDetails.id);
            self.initRolesDataSource();
            self.initGroupsDataSource();
            self.setManageRestrictionMessage('Assign User: ' + $scope.userEditableFields.firstName + ' ' + $scope.userEditableFields.lastName);
            self.getModulesForRoles();

            $scope.isUserLoaded = true;

            initModulesDefer.resolve();
        }).catch(function (e) {
            // show error
            errorService.handle(e);
            tipLoader.stop();
        }).finally(function () {
            $scope.disabledActions = false;
        });

        $scope.modulesMultiSelectChange = function () {
            self.getModulesForRoles();
            $scope.updateItem();
        };

        // update user data
        $scope.updateItem = function () {
            if (!$scope.validatePhoneNumbers()) {
                return;
            }
            tipLoader.start();

            $scope.disabledActions = true;

            $scope.nonDeloitteUserDataSource.data()[0].dirty = true;

            $q.all([$scope.nonDeloitteUserDataSource.sync()]).then(function () {
                tipNotification.showToasterMessage('Changes have been successfully applied', 'success');
            }).finally(function () {
                $scope.disabledActions = false;
                tipLoader.stop();
            });
        };

        // cancel all custom changes
        $scope.cancelCustomChanges = function () {
            $scope.userEditableFields = angular.copy(self.latestState);
        };

        // handler for reset password
        $scope.sendPasswordReset = function () {
            tipDialogFactory.confirmation({
                title: 'Reset User Password',
                messages: ['Are you sure you want to reset password ' + $scope.userDetails.firstName + ' ' + $scope.userDetails.lastName],
                actions: [{
                    label: 'Cancel',
                    class: 'btn btn-secondary',
                    action: function (dialogInstance) {
                        dialogInstance.dismiss('cancel');
                    }
                }, {
                    label: 'Ok',
                    class: 'btn btn-primary',
                    action: function (dialogInstance) {
                        dialogInstance.dismiss('cancel');

                        userService.sendPasswordReset($scope.userDetails.id).then(function () {
                            tipNotification.showToasterMessage('Reset password link has been sent successfully', 'success');
                        }).catch(function (error) {
                            error = error.error ? error.error.message : 'Server error';
                            tipNotification.showToasterMessage(error, 'error');
                        });
                    }
                }]
            });
        };

        // handler for sending CIAM invite
        var ciamInviteTemplate = '';
        $templateRequest('tip.portal/components/tip.aa.components/user-manage/non-deloitte-user/modal/ciam-invite.html').then(function (template) {
           ciamInviteTemplate = template;
           $scope.ciamInviteWindow.refresh();
        });

        $scope.ciamInviteOptions = {
           minWidth: '600px',
           maxWidth: '1100px',
           visible: false,
           content: {
               template: function () {
                   return ciamInviteTemplate;
               }
           },
           title: false,
           draggable: false,
           modal: true
        };

        $scope.sendCiamInvite = function () {
           $scope.ciamInviteWindow.center();
           $scope.ciamInviteWindow.open();
        };

        // datasource for current user
        $scope.nonDeloitteUserDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            requestStart: function (e) {
                tipLoader.start();
            },
            requestEnd: function (e) {
                tipLoader.stop();
            },
            error: function (e) {
                tipLoader.stop();
                if (e.status === 'error' && e.xhr && e.xhr.status === 404) {
                    $state.go(adminState + '.aa.non-deloitte-user-search');
                } else {
                    errorService.handle(e);
                }
            },
            transport: {
                read: {
                    url: apiService.entity.nonDeloitteUser + '(' + $scope.nonDeloitteUserGuid + ')?$expand=modules'
                },
                update: {
                    url: apiService.entity.nonDeloitteUser + '(' + $scope.nonDeloitteUserGuid + ')',
                    dataType: 'json',
                    type: 'PUT',
                    contentType: 'application/json;IEEE754Compatible=true'
                },
                parameterMap: function (options, type) {
                    if (type === 'read') {
                        var context = $scope.nonDeloitteUserDataSource.transport;
                        return commonConfig.fixODataV4FilterParameterMap.apply(context, arguments);
                    } else if (type === 'update') {
                        options.firstName = $scope.userEditableFields.firstName;
                        options.lastName = $scope.userEditableFields.lastName;
                        options.email = $scope.userEditableFields.email;
                        options.userStatusDescription = getUserStatusName($scope.userEditableFields.userStatus);
                        options.userStatus = $scope.userEditableFields.userStatus;
                        options.workPhone = $scope.userEditableFields.workPhone;
                        options.cellPhone = $scope.userEditableFields.cellPhone;

                        options.provider = $scope.userEditableFields.provider;
                        options.providerId = $scope.userEditableFields.providerId;

                        options.countryCode = $scope.userEditableFields.countryCode;
                        options.office = $scope.userEditableFields.office;
                        options.department = $scope.userEditableFields.department;
                        options.title = $scope.userEditableFields.title;

                        options.modules = $scope.selectedModules.list.map(function (item) {
                            return {id: item.id};
                        });
                        $scope.userDetails = angular.copy(options);
                        return JSON.stringify(options);
                    }
                }
            },
            change: function (data) {
                if (data.items.length === 0) {
                    userDefer.reject();
                } else if (data.action !== 'sync') {
                    var passwordLastTimeReset;
                    if ($scope.userDetails) {
                        (passwordLastTimeReset = $scope.userDetails.passwordLastTimeReset);
                    }
                    $scope.userDetails = angular.copy(data.items[0]);
                    $scope.userDetails.passwordLastTimeReset = $scope.userDetails.passwordLastTimeReset || passwordLastTimeReset;

                    $scope.assignGroupsRunOptionsDefaults.client = {
                        clientId: $scope.userDetails.client,
                        clientName: _.escape($scope.userDetails.clientName)
                    };

                    $scope.userEditableFields = {
                        firstName: $scope.userDetails.firstName,
                        lastName: $scope.userDetails.lastName,
                        email: $scope.userDetails.email,
                        userStatusDescription: $scope.userDetails.userStatusDescription,
                        userStatus: $scope.userDetails.userStatus,
                        workPhone: $scope.userDetails.workPhone || '',
                        cellPhone: $scope.userDetails.cellPhone || '',
                        countryCode: $scope.userDetails.countryCode || '',
                        office: $scope.userDetails.office || '',
                        department: $scope.userDetails.department || '',
                        title: $scope.userDetails.title || '',
                        provider: $scope.userDetails.provider,
                        providerId: $scope.userDetails.providerId
                    };

                    initPhones();

                    $scope.selectedModules.list = [];
                    var moduleIds = [];
                    if ($scope.userDetails.modules.length) {
                        $scope.userDetails.modules.forEach(function (item) {
                            moduleIds.push(item.id);
                            $scope.selectedModules.list.push({id: item.id, name: item.name});
                        });
                    }

                    moduleDefer.promise.then(function () {
                        setClientRules();
                    });

                    // save latest state of non deloitte user
                    self.latestState = angular.copy($scope.userEditableFields);
                    self.latestState.modules = [];
                    $scope.userDetails.modules.forEach(function (item) {
                        self.latestState.modules.push(item.id);
                    });

                    // $scope.isLocalProvider = $scope.userDetails.providerId === localProviderId;
                    $scope.isCIAMProvider = $scope.userDetails.providerId.toLowerCase() === CIAMProviderId.toLowerCase();

                } else if (data.action === 'sync') {
                    self.latestState = angular.copy($scope.userEditableFields);
                    self.latestState.modules = [];
                    $scope.selectedModules.list.forEach(function (item) {
                        self.latestState.modules.push(item.id);
                    });
                }

                if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                    $scope.$apply();
                }
            },
            schema: {
                model: {
                    id: 'id'
                }
            }
        });

        // get data for current user
        $scope.nonDeloitteUserDataSource.read().always(function () {
            userDefer.resolve();
            userService.getUserCiamDetails($scope.userDetails.id).then(function (response) {
                if(response && response.state)
                {
                    $scope.isCiamUserRegistered = response.state.toLowerCase() == "registered" ? true :false;
                    $scope.isCiamUserInviteSent = response.state.toLowerCase() == "pending" || response.state.toLowerCase() == "registered" ? true:false
                    //$scope.ciamStatus = response.status.toLowerCase();
                    $scope.isCIAMProvider = $scope.userDetails.providerId.toLowerCase() === CIAMProviderId.toLowerCase();
                }
            }).catch(function (error) {
                error = error.error ? error.error.message : 'Server error';
                tipNotification.showToasterMessage(error, 'error');
            });
        });

        $scope.userStatusChange = function (value) {
            $scope.userEditableFields.userStatus = value;
        };

        // go to search result
        $scope.goBack = function () {
            $state.go(adminState + '.aa.non-deloitte-user-search', {
                type: stateParams.type,
                queryString: stateParams.queryString
            });
        };

        $scope.hasChanges = function (prop) {
            return self.hasChanges($scope.userEditableFields);
        };

        $scope.modulesOptions = {
            placeholder: 'Select Modules ...',
            dataTextField: 'name',
            dataValueField: 'id',
            dataSource: {
                type: 'odata-v4',
                transport: {
                    read: {
                        url: apiService.modules.get
                    }
                },
                sort: {field: 'name', dir: 'asc'}
            },
            dataBound: function (event) {
                var modulesMultiselect = event.sender;
                $scope.modules = modulesMultiselect.dataSource.data().map(function (item) {
                    return {id: item.id, name: item.name};
                });
                moduleDefer.resolve();
            }
        };

        $scope.sendMfaAppLink = function () {
            userService.sendMfaAppLink($scope.userDetails.id).then(function () {
                tipNotification.showToasterMessage('MFA App link has been sent successfully', 'success');
            }).catch(function (error) {
                error = error.error ? error.error.message : 'Server error';
                tipNotification.showToasterMessage(error, 'error');
            });
        };
        $scope.revokeMfaApp = function () {
            userService.revokeMfaApp($scope.userDetails.id).then(function () {
                tipNotification.showToasterMessage('Revoke MFA App link has been sent successfully', 'success');
            }).catch(function (error) {
                error = error.error ? error.error.message : 'Server error';
                tipNotification.showToasterMessage(error, 'error');
            });
        };
        $scope.resendActivationLink = function () {
            userService.resendActivationLink($scope.userDetails.id,true).then(function () {
              tipNotification.showToasterMessage('Activation link sent successfully', 'success');
            }).catch(function (error) {
              error = error.error ? error.error.message : 'Server error';
              tipNotification.showToasterMessage(error, 'error');
            });
        };
        //   $scope.ciamUserStatusChange = function(value) {
        //     console.log(value);
        //     userService.UpdateUserStatus($scope.userDetails.id,value).then(function () {
        //       tipNotification.showToasterMessage('User status updated', 'success');
        //     }).catch(function (error) {
        //       error = error.error ? error.error.message : 'Server error';
        //       tipNotification.showToasterMessage(error, 'error');
        //     });
        // }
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
                    return;
                }
            }
        };

        function initPhones() {
            // parse work phone
            if ($scope.userDetails.workPhoneData) {
                var workPhoneData = $scope.userDetails.workPhoneData;
                $scope.phones.workPhoneNumber = workPhoneData.number;

                $scope.phones.selectedWorkRegionCode = {
                    id: workPhoneData.region,
                    name: getCountryCodeString(workPhoneData.region, workPhoneData.countryCode)
                };
            } else if ($scope.userDetails.workPhone) {
                $scope.phones.workPhoneNumber = $scope.userDetails.workPhone;
            }
            // parse cell phone
            if ($scope.userDetails.cellPhoneData) {
                var cellPhoneData = $scope.userDetails.cellPhoneData;
                $scope.phones.cellPhoneNumber = cellPhoneData.number;

                $scope.phones.selectedCellRegionCode = {
                    id: cellPhoneData.region,
                    name: getCountryCodeString(cellPhoneData.region, cellPhoneData.countryCode)
                };
            } else if ($scope.userDetails.cellPhone) {
                $scope.phones.cellPhoneNumber = $scope.userDetails.cellPhone;
            }

            setTimeout($scope.validatePhoneNumbers);
        }

        $scope.validatePhoneNumbers = function () {
            var workPhoneResult = !$scope.phones.workPhoneNumber ||
                $scope.nonDeloitteCellPhoneValidation.validate() && $scope.phones.selectedWorkRegionCode;
            var cellPhoneResult = !$scope.phones.cellPhoneNumber ||
                $scope.nonDeloitteWorkPhoneValidation.validate() && $scope.phones.selectedCellRegionCode;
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
                if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                    $scope.$apply();
                }
            }
        };
        $scope.setWorkPhoneNumber = function () {
            if (!$scope.userEditableFields) {
                return;
            }
            $scope.userEditableFields.workPhone = '';
            if ($scope.phones.selectedWorkRegionCode) {
                $scope.userEditableFields.workPhone += $scope.phones.selectedWorkRegionCode.name.split(' ')[1];
            }
            if (/^\d+$/.test($scope.phones.workPhoneNumber)) {
                $scope.userEditableFields.workPhone += $scope.phones.workPhoneNumber;
            }

            if (!$scope.phones.workPhoneNumber) {
                $scope.userEditableFields.workPhone = '';
            }

            $scope.hasChanges();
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
                if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                    $scope.$apply();
                }
            }
        };
        $scope.setCellPhoneNumber = function () {
            if (!$scope.userEditableFields) {
                return;
            }
            $scope.userEditableFields.cellPhone = '';
            if ($scope.phones.selectedCellRegionCode) {
                $scope.userEditableFields.cellPhone += $scope.phones.selectedCellRegionCode.name.split(' ')[1];
            }
            if (/^\d+$/.test($scope.phones.cellPhoneNumber)) {
                $scope.userEditableFields.cellPhone += $scope.phones.cellPhoneNumber;
            }

            if (!$scope.phones.cellPhoneNumber) {
                $scope.userEditableFields.cellPhone = '';
            }

            $scope.hasChanges();
        };

        dirtyChecking.bind($scope, $scope.hasChanges);

        function getUserStatusName(index) {
            var names = ['Undefined', 'Enabled', 'Disabled', 'Deleted'];

            return names[index];
        }

        $scope.clientRules = {};
        $scope.clientRulesPaterns = {};

        $scope.clientRulesDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function () {
                        return apiService.clientRules.get + '(' + $scope.userDetails.client + ')';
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
                        $scope.clientRules[$scope.userDetails.client] = data.domains.split(',');
                        $scope.clientRulesPaterns[$scope.userDetails.client] = data.domains.split(',').map(function (item) {
                            return '\@' + item + '$';
                        }).join('|');
                    }
                });

                applyClientRulesDefer.resolve();
                $timeout(function () {
                    $scope.nonDeloitteUserEditValidation.validate();
                }, 0);
            },
            serverFiltering: true
        });

        $scope.editCountryCode = function () {
            $scope.countryCodeEdited = true;
        };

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

        function setClientRules() {
            $scope.clientRulesDataSource.read();
        }

        // new functionality
        $scope.localProviderId = localProviderId;
        $scope.parentUpdate = function (providerId, caption) {
            $scope.userDetails.provider = caption;
            $scope.userDetails.providerId = providerId;
        };
        var providerDefer = $q.defer();
        var prevSelectedProvider;
        var clientId;
        var clientType;
        var providers = [];
        var providerDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: apiService.providers.get
                }
            },
            schema: {
                data: function (response) {
                    providers = response.value;
                    providerDefer.resolve();

                    return response.value;
                }
            },
            sort: {field: 'name', dir: 'asc'}
        });

        $scope.provider = {};

        if ($scope.hasManageProviderPermission) {
            providerDataSource.read();
        }

        $scope.providerOptions = {
            autoBind: true,
            placeholder: 'Select Provider ...',
            dataTextField: 'caption',
            dataValueField: 'providerId',
            template: function (item) {
                if (item.isDefault) {
                    return '<span style="font-weight: bold;">' + item.caption + '</span>';
                } else if (item.disabled) {
                    return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
                } else {
                    return '<span>' + item.caption + '</span>';
                }
            },
            valueTemplate: function (item) {
                if (item.isDefault) {
                    return '<span style="font-weight: bold;">' + item.caption + '</span>';
                } else if (item.disabled) {
                    return '<span style="color: #000;" class="k-state-disabled">' + item.caption + '</span>';
                } else {
                    return '<span>' + item.caption + '</span>';
                }
            },
            change: function () {
                prevSelectedProvider = $scope.provider.selectedProvider.providerId;
                $scope.userEditableFields.provider = $scope.provider.selectedProvider.caption;
                $scope.userEditableFields.providerId = $scope.provider.selectedProvider.providerId;

                if ($scope.$root && $scope.$root.$$phase !== '$apply' && $scope.$root.$$phase !== '$digest') {
                    $scope.$apply();
                }
            },
            dataBound: function () {
                $scope.userEditableFields.provider = $scope.provider.selectedProvider.caption;
                $scope.userEditableFields.providerId = $scope.provider.selectedProvider.providerId;
            },
            dataSource: new kendo.data.DataSource({data: []})
        };
        $scope.userTypes = {
            AA: 1,
            FEDERATED: 2
        };
        $scope.selectedUserType = $scope.userTypes.AA;
        $scope.userTypeChange = function (userType) {
            $scope.selectedUserType = userType;
            var data = [];

            providers
                .filter(function (provider) {
                    return $scope.listOfAssignedProviders.length ? $scope.listOfAssignedProviders[provider.providerId] : true;
                })
                .map(function (provider) {
                    if ($scope.listOfAssignedProviders[provider.providerId]) {
                        provider.disabled = !$scope.listOfAssignedProviders[provider.providerId].enabled;
                        provider.isDefault = $scope.listOfAssignedProviders[provider.providerId].isDefault;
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

            if ($scope.provider.selectedProvider && !data.some(function (item) {
                    return item.providerId === $scope.provider.selectedProvider.providerId
                })) {
                $scope.provider.selectedProvider = data.filter(function (item) {
                    return item.providerId === prevSelectedProvider
                })[0];
                !$scope.provider.selectedProvider && ($scope.provider.selectedProvider = data[0]);
            }

            $scope.providerOptions.dataSource = new kendo.data.DataSource({data: data});
        };
        $scope.initialStateProviderId;

        // assigned providers to client functionality
        var clientProvidersDataSource = new kendo.data.DataSource({
            type: 'odata-v4',
            transport: {
                read: {
                    url: function () {
                        return apiService.clientProviders.get + '(clientId=' + clientId + ',clientType=' + clientType + ')';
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

        function setClientProviders() {
            $scope.listOfAssignedProviders.length = clientProvidersDataSource.data().length;

            clientProvidersDataSource.data().forEach(function (item) {
                $scope.listOfAssignedProviders[item.providerId] = item;
            });
        }

        userDefer.promise.then(function () {
            showListOfProvidersLoader();
            $scope.initialStateProviderId = $scope.userDetails.providerId;
            prevSelectedProvider = $scope.userDetails.providerId;

            clientId = $scope.userDetails.client;
            clientType = $scope.userDetails.clientType;

            $scope.listOfAssignedProviders = {
                length: 0
            };

            $scope.provider.selectedProvider = {
                providerId: $scope.userDetails.providerId,
                caption: $scope.userDetails.provider
            };

            var mainPromise;
            if (!$scope.hasManageProviderPermission) {
                mainPromise = $q.all([providerDefer.promise]);
            } else {
                mainPromise = $q.all([clientProvidersDataSource.read(), providerDefer.promise]);
            }

            mainPromise.then(function () {
                setClientProviders();
                if (localProviderId === $scope.provider.selectedProvider.providerId) {
                    $scope.userTypeChange($scope.userTypes.AA);
                } else {
                    $scope.userTypeChange($scope.userTypes.FEDERATED);
                }
            }).finally(function () {
                $scope.showingListOfProvidersLoader = false;
            });
        });
    }
})();
