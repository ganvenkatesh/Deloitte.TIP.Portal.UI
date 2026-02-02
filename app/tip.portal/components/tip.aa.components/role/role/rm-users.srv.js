(function () {
    'use strict';

    function initEntity($c, $injector, modalOptions) {
        var result = {};

        var userApi = $injector.get('tip.portal.components.aa.api.user-service');

        var portalConfig = $injector.get('portalConfig');

        var userAccountTypes = userApi.getAccountTypes();

        var NON_DELOITTE_USER = userApi.getNonDeloitteUserType();

        var userStatusDescriptions = userApi.getUserStatuses();

        var roleAvailableToExternalUsers = modalOptions.entity.hasOwnProperty('availableToExternalUsers') ? modalOptions.entity.availableToExternalUsers : true;


        if (modalOptions.subMode === 'add') {
            result.entityOptions = { //usersList
                autoBind: false,
                scrollable: true,
                selectable: 'row', // ability to select only one row
                filterable: {
                    extra: false,
                    operators: {
                        string: {
                            eq: 'Equal to',
                            startswith: 'Starts with',
                            contains: 'Contains',
                            doesnotcontain: 'Does not contain',
                            endswith: 'Ends with',
                            neq: 'Not equal to'
                        }
                    }
                },
                change: function () {
                    var selectedRows = this.select();
                    var selectedDataItems = [];
                    for (var i = 0; i < selectedRows.length; i++) {
                        var dataItem = this.dataItem(selectedRows[i]);
                        selectedDataItems.push(dataItem);
                    }
                    var value = _.last(selectedDataItems);
                    if (value.accountType === NON_DELOITTE_USER && !roleAvailableToExternalUsers) {
                        $c.$scope.showEntityErrorA(modalOptions.strings.addNonDeloitteUserForRestrictedRole, 'error');
                    } else {
                        if ($c.alreadyAddedRelEntities.indexOf(value.id) === -1) {
                            $('input[type="radio"]', selectedRows[0]).prop('checked', true);
                            $c.$scope.$apply(function ($scope) {
                                $scope.hideEntityError();
                                $scope.setEntityValue(value);
                                $scope.setRelatedEntityTitle(value ? 'Selected User' : 'Choose User');
                            });
                        } else {
                            $c.$scope.showEntityErrorA(modalOptions.strings.addDuplicateEntityError, 'warning');
                        }
                    }
                },
                pageable: {
                    pageSizes: [5, 10, 15, 20],
                    pageSize: 5,
                    info: false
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
                columns: [{  // not implemented yet in tipui
                    tipRadio: true,
                    template: roleAvailableToExternalUsers ? '<span class="radio"><label><input type="radio" name="one_item_select" /><span></span></label></span>' : function (dataItem) {
                        var result = '<span class="radio"><label><input type="radio" name="one_item_select"/><span></span></label></span>';
                        if (dataItem.accountType === NON_DELOITTE_USER || $c.alreadyAddedRelEntities.indexOf(dataItem.id) !== -1) {
                            result = '<span class="radio disabled"><label><input type="radio" name="one_item_select" disabled="disabled"/><span></span></label></span>';
                        }
                        return result;
                    }
                }, {
                    field: 'lastName',
                    title: 'Last Name',
                    groupable: false,
                    sortable: true,
                    width: 150,
                    fullSearch: true
                }, {
                    field: 'firstName',
                    title: 'First Name',
                    groupable: false,
                    sortable: true,
                    width: 150,
                    fullSearch: true
                }, {
                    field: 'email',
                    title: 'Email',
                    groupable: false,
                    sortable: true,
                    width: 150,
                    fullSearch: true
                }, {
                    title: 'Modules',
                    template: function (dataItem) {
                        return _.filter(dataItem.modules, {"id": portalConfig.getCurrentModuleID()}).map(function (module) {
                            return module.name;
                        }).join(', ');
                        /*
                        var template = '';
                        _.forEach(dataItem.modules, function (module) {
                            // Implementation with tip-tag
                            //template += '<span class="tip-tag tag-disabled tag-xs" title="' + module.name + '">' + module.name + '</span>';
                        });
                        return  template;*/
                    },
                    groupable: false,
                    filterable: true,
                    sortable: true,
                    width: 150
                }, {
                    field: 'accountType',
                    title: 'User Type',
                    groupable: false,
                    values: userAccountTypes,
                    filterable: false,
                    sortable: false,
                    width: 150
                }, {
                    field: 'userStatusDescription',
                    title: 'Status',
                    groupable: false,
                    values: userStatusDescriptions,
                    filterable: false,
                    sortable: false,
                    width: 150
                }]
            };
            result.selectedEntityDefer = $injector.get('$q').defer();
            result.selectEntityDataSource = {
                type: 'odata-v4',
                transport: {
                    read: {
                        url: function (e) {
                            return $c.apiService.user.get +
                                '?$expand=modules&$select=id,lastName,firstName,email,accountType,' +
                                'userStatus,userStatusDescription';
                        }
                        //Filter for current user module context. Uncomment it when it will be once again needed
                        /*,
                        beforeSend: function(e, request) {
                            if(request.url.indexOf('filter=') > -1) {
                                request.url = request.url.replace('filter=', 'filter=UserModules/any(x: x/ModuleId eq ' + modalOptions.moduleId + ')+and+');
                            } else {
                                request.url+= '&$filter=UserModules/any(x: x/ModuleId eq ' + modalOptions.moduleId + ')'
                            }
                        }*/
                    },
                    parameterMap: $injector.get('commonConfig').fixODataV4FilterParameterMap
                },
                error: function (e) {
                    $c.$scope.errorLoading(e);
                },
                change: function () {
                    result.selectedEntityDefer.resolve();
                },
                schema: {
                    model: {
                        id: 'id'
                    }
                },
                serverFiltering: true,
                pageSize: 5,
                sort: {field: "lastName", dir: "asc"},
                serverPaging: true,
                serverSorting: true
            };
        } else {
            result.entityOptions = {};
        }

        return result;
    }


    function RM_Users($injector) {

        return {
            add: function (module, role, callback) {
                // true if availableToExternalUsers === false - we have to show Note
                var note = role.hasOwnProperty('availableToExternalUsers') ? !role.availableToExternalUsers : false;
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'add',
                                initEntity: initEntity,
                                entityComponent: 'grid',
                                strings: {
                                    relatedEntityTitle: 'Choose user',
                                    kendoWindowTitle: 'Assign Role: ' + role.name,
                                    addDuplicateEntityError: 'You have already assigned this user to the role, please edit restriction on existing assignments',
                                    addNonDeloitteUserForRestrictedRole: 'You cannot assign Non-Deloitte users to the role because the role is not allowed for Non-Deloitte Users',
                                    entityNote: note ? 'Note: The role is not available for Non-Deloitte users. You will not be able to assign Non-Deloitte users.' : false
                                },
                                keys: {
                                    relEntityId: 'tipUserId',
                                    relEntity: 'tipUser',
                                    entityId: 'tipRoleId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: role,
                                relatedEntity_id: false,
                                callback: callback
                            };
                        }
                    }
                };
            },
            edit: function (module, role, user_id, callback) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'edit',
                                initEntity: initEntity,
                                entityComponent: '',
                                strings: {
                                    relatedEntityTitle: 'Choose user',
                                    kendoWindowTitle: 'Manage restrictions'
                                },
                                keys: {
                                    relEntityId: 'tipUserId',
                                    relEntity: 'tipUser',
                                    entityId: 'tipRoleId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: role,
                                relatedEntity_id: user_id,
                                callback: callback
                            };
                        }
                    }
                };
            }

        };
    }

    RM_Users.$inject = ['$injector'];

    angular
        .module('tip.portal.components.aa.role')
        .factory('tip.portal.components.aa.role.rm-users', RM_Users);

})();
