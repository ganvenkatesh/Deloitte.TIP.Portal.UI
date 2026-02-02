(function () {
    'use strict';

    function initEntity($c, $injector, modalOptions) {
        var result = {};
        var errorHandler = $injector.get('tip.portal.components.common-error-handling.service');

        if (modalOptions.subMode === 'add') {

            var isGlobal = modalOptions.groupType.toLowerCase() === 'global';

            var getGroupsCall;
            var Groups = $injector.get('tip.portal.components.aa.api.group-service');
            var apiService = $injector.get('tip.portal.components.aa.end-point.end-point-service');
            var httpService = $injector.get('tip.portal.components.aa.api.httpService');
            var commonConfig = $injector.get('commonConfig');

            if (isGlobal) {
                getGroupsCall = Groups.getGlobalClientGroupsUrl(false, 'clients');
            } else {
                getGroupsCall = Groups.getNonClientByModuleIdUrl(modalOptions.moduleId, false, 'clients');
            }

            result.entityOptions = {
                dataTextField: 'name',
                dataValueField: 'id',
                autoWidth: true,
                valuePrimitive: false,
                dataBound: $c.adjustDropDownWidth,
                filter: 'contains',
                dataSource: {
                    type: 'odata-v4',
                    transport: {
                        read: {
                            url: function () {
                                return apiService.groups.get + getGroupsCall.urlParams;
                            }
                        },
                        parameterMap: function (options, type) {
                            var json = commonConfig.fixODataV4FilterParameterMap.apply(this, arguments);
                            if (isGlobal) {
                                json.$filter += ' and clients/any(client: client/name ne null)';
                            } else {
                                json.$filter += ' and not clients/any()';
                            }
                            return json;
                        }
                    },
                    filter: getGroupsCall.filter,
                    error: function (e) {
                        $c.$scope.errorLoading(e);
                    },
                    schema: {
                        model: {
                            id: 'id'
                        }
                    },
                    pageSize: 50,
                    serverPaging: true,
                    serverFiltering: true,
                    sort: {
                        field: getGroupsCall.orderBy,
                        dir: "desc"
                    }
                },
                template: modalOptions.entity.availableToExternalUsers === false && isGlobal ? function (group) {
                    if (group.clients.length > 0) {
                        return '<span class="restrictedItem">' + group.name + '</span>';
                    }
                    return group.name;
                } : undefined,
                select: function (e) {
                    if(e.item) {
                        var group = this.dataItem(e.item.index());
                        $c.$scope.startLoading();
                        httpService.get(apiService.roles.get + '(' + modalOptions.entity.id + ')' +
                            '/authStatements?$expand=tipGroup&$top=1' +
                            '&$filter=(tipGroupId+ne+null+and+tipGroupId+eq+' + group.id + ')')
                            .then(function (result) {
                                if (result.value && result.value.length) {
                                    $c.$scope.showEntityError(modalOptions.strings.addDuplicateEntityError);
                                    $c.$scope.setValidationState(false);
                                } else if (modalOptions.entity.availableToExternalUsers === false && isGlobal) {
                                    if (e.item[0].children[0] && e.item[0].children[0].className === 'restrictedItem') {
                                        $c.$scope.showEntityError(modalOptions.strings.entityNote.replace('%GroupName%', e.item[0].innerText));
                                        $c.$scope.setValidationState(false);
                                    } else {
                                        $c.$scope.hideEntityError();
                                        $c.$scope.setValidationState(true);
                                    }
                                } else {
                                    $c.$scope.hideEntityError();
                                    $c.$scope.setValidationState(true);
                                }
                                $c.$scope.stopLoading();
                            }, function(){
                                $c.$scope.stopLoading();
                            });
                    }
                },
                popup: {
                    appendTo: '.restrictions-manage'
                }
            };
        }
        return result;
    }


    function RM_Groups($injector) {
        return {
            add: function (module, role, groupType, callback) {
                var isGlobal = groupType.toLowerCase() === 'global';
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'add',
                                initEntity: initEntity,
                                entityComponent: 'dropdown',
                                validateState: role.availableToExternalUsers === false && isGlobal ? function (group) {
                                    return group.clients.length === 0;
                                } : undefined,
                                strings: {
                                    relatedEntityTitle: 'Choose group',
                                    kendoWindowTitle: 'Assign Role: ' + role.name,
                                    entityNote: 'You cannot assign role ' + role.name + ' to the client %GroupName% $GroupName because the role is not allowed for Non-Deloitte users',
                                    addDuplicateEntityError: 'You have already assigned this group to the role, please edit restriction on existing assignments'
                                },
                                keys: {
                                    relEntityId: 'tipGroupId',
                                    relEntity: 'tipGroup',
                                    entityId: 'tipRoleId'
                                },
                                moduleId: module.id,
                                module: module,
                                entity: role,
                                groupType: groupType,
                                callback: callback
                            };
                        }
                    }
                };
            },
            edit: function (module, role, group_id, callback) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'edit',
                                initEntity: initEntity,
                                entityComponent: '',
                                strings: {
                                    relatedEntityTitle: 'Choose group',
                                    kendoWindowTitle: 'Manage Restrictions'
                                },
                                keys: {
                                    relEntityId: 'tipGroupId',
                                    relEntity: 'tipGroup',
                                    entityId: 'tipRoleId'
                                },
                                moduleId: module.id,
                                module: module,
                                entity: role,
                                relatedEntity_id: group_id,
                                callback: callback
                            };
                        }
                    }
                };
            }

        };
    }

    RM_Groups.$inject = ['$injector'];

    angular
        .module('tip.portal.components.aa.role')
        .factory('tip.portal.components.aa.role.rm-groups', RM_Groups);

})();
