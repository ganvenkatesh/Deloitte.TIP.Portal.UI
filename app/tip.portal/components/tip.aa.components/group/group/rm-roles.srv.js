(function () {
    'use strict';
    angular
        .module('tip.portal.components.aa.group')
        .factory('tip.portal.components.aa.group.rm-roles', RM_Roles);

    function initEntity($c, $injector, modalOptions) {
        var result = {};

        var errorHandler = $injector.get('tip.portal.components.common-error-handling.service');

        if (modalOptions.subMode === 'add') {
            var getRolesPr = $injector.get('tip.portal.components.aa.api.role-service')
                .getByModuleId(modalOptions.moduleId).then(function (response) {
                    response = $c.filterAdded(response,
                        'You have already assigned this group to all roles in module %module%, please edit restrictions on existing assignments or create new role',
                        'There are no roles in module %module%, please create new role first', modalOptions.module.name);
                    return response;
                }).catch(function (e) {
                    return e;
                });

            result.entityOptions = {
                dataTextField: 'name',
                dataValueField: 'id',
                autoWidth: true,
                valuePrimitive: false,
                dataBound: $c.adjustDropDownWidth,
                dataSource: {
                    type: 'odata-v4',
                    transport: {
                        read: function (options) {
                            getRolesPr.then(function (response) {
                                options.success(response);
                            }).catch(function (e) {
                                var sanitizedRespond = errorHandler.sanitizeJSON(e);
                                options.error(sanitizedRespond);
                            });
                        }
                    },
                    error: function (e) {
                        $c.$scope.errorLoading(e);
                    }
                },
                template: modalOptions.isNonDeloitteUsersPresent ? function (role) {
                    if (role.hasOwnProperty('availableToExternalUsers') && role.availableToExternalUsers === false) {
                        return '<span class="restrictedItem">' + role.name + '</span>';
                    }
                    return role.name;
                } : undefined,
                select: function (e) {
                    if (e.item[0].children[0] && e.item[0].children[0].className === 'restrictedItem') {
                        $c.$scope.$apply(function ($scope) {
                            $scope.showEntityError(modalOptions.strings.entityNote.replace('%role%', e.item[0].innerText));
                            $scope.setValidationState(false);
                        });
                    } else {
                        $c.$scope.$apply(function ($scope) {
                            $scope.hideEntityError();
                            $scope.setValidationState(true);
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


    function RM_Roles($injector) {

        return {
            add: function (module, group, entityNote, isNonDeloitteUsersPresent) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'add',
                                initEntity: initEntity,
                                entityComponent: 'dropdown',
                                isNonDeloitteUsersPresent: isNonDeloitteUsersPresent,
                                validateState: isNonDeloitteUsersPresent ? function (role) {
                                    if (Object.prototype.hasOwnProperty.call(role, 'availableToExternalUsers')) {
                                        return role.availableToExternalUsers;
                                    }
                                    return true;
                                } : undefined,
                                strings: {
                                    relatedEntityTitle: 'Choose role',
                                    kendoWindowTitle: 'Manage restrictions',
                                    entityNote: entityNote
                                },
                                keys: {
                                    relEntityId: 'tipRoleId',
                                    relEntity: 'tipRole',
                                    entityId: 'tipGroupId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(group)
                            };
                        }
                    }
                };
            },
            edit: function (module, group, role_id) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'edit',
                                initEntity: initEntity,
                                entityComponent: '',
                                strings: {
                                    relatedEntityTitle: '',
                                    kendoWindowTitle: 'Manage restrictions'
                                },
                                keys: {
                                    relEntityId: 'tipRoleId',
                                    relEntity: 'tipRole',
                                    entityId: 'tipGroupId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(group),
                                relatedEntity_id: role_id
                            };
                        }
                    }
                };
            }

        };
    }

    RM_Roles.$inject = ['$injector'];

})();
