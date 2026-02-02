(function () {
    'use strict';
    angular
        .module('tip.portal.components.aa.user-manage')
        .factory('tip.portal.components.aa.user-manage.rm-roles-du', RM_RolesDU)
        .factory('tip.portal.components.aa.user-manage.rm-roles-ndu', RM_RolesNDU);

    // Current implementation used for Deloitte and Non-Deloitte users

    function initEntity($c, $injector, modalOptions) {
        var result = {};

        var errorHandler = $injector.get('tip.portal.components.common-error-handling.service');

        if (modalOptions.subMode === 'add') {
            var getRolesPr = $injector.get('tip.portal.components.aa.api.role-service')
                .getByModuleId(modalOptions.moduleId).then(function (response) {
                    response = $c.filterAdded(response,
                        'You have already assigned this user to all roles in module %module%, please edit restrictions on existing assignments or create new role',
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
                template: modalOptions.mode === 'role-on-user-details' ? undefined : function (role) {
                    if (role.availableToExternalUsers === false) {
                        return '<span class="restrictedItem">' + role.name + '</span>';
                    }
                    return role.name;
                },
                select: modalOptions.mode === 'role-on-user-details' ? undefined : function (e) {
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


    function RM_RolesDU($injector) {
        return {
            add: function (module, user, title) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                mode: 'role-on-user-details',
                                subMode: 'add',
                                initEntity: initEntity,
                                entityComponent: 'dropdown',
                                strings: {
                                    relatedEntityTitle: 'Choose role',
                                    kendoWindowTitle: (title || 'Manage restrictions')
                                },
                                keys: {
                                    relEntityId: 'tipRoleId',
                                    relEntity: 'tipRole',
                                    entityId: 'tipUserId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(user)
                            };
                        }
                    }
                };
            },
            edit: function (module, user, role_id, readOnly) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                mode: 'role-on-user-details',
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
                                    entityId: 'tipUserId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(user),
                                relatedEntity_id: role_id,
                                readOnly: readOnly
                            };
                        }
                    }
                };
            }

        };
    }

    RM_RolesDU.$inject = ['$injector'];

    function RM_RolesNDU($injector) {
        return {
            add: function (module, user, title) {
                return {
                    resolve: {
                        modalOptions: function () {
                            return {
                                subMode: 'add',
                                initEntity: initEntity,
                                entityComponent: 'dropdown',
                                validateState: function (role) {
                                    if (Object.prototype.hasOwnProperty.call(role, 'availableToExternalUsers')) {
                                        return role.availableToExternalUsers;
                                    }
                                    return true;
                                },
                                strings: {
                                    relatedEntityTitle: 'Choose role',
                                    kendoWindowTitle: (title || 'Manage restrictions'),
                                    entityNote: 'You cannot assign Non-Deloitte users to the role %role% because the role is not allowed for Non-Deloitte Users'
                                },
                                keys: {
                                    relEntityId: 'tipRoleId',
                                    relEntity: 'tipRole',
                                    entityId: 'tipUserId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(user)
                            };
                        }
                    }
                };
            },
            edit: function (module, user, role_id, readOnly) {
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
                                    entityId: 'tipUserId'
                                },
                                module: module,
                                moduleId: module.id,
                                entity: angular.copy(user),
                                relatedEntity_id: role_id,
                                readOnly: readOnly
                            };
                        }
                    }
                };
            }

        };
    }

    RM_RolesNDU.$inject = ['$injector'];

})();
