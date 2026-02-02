(function () {
    angular.module('tip.portal.components.aa.common-components').directive('tipAaManageRoles', ['$q', 'tip.portal.components.aa.end-point.end-point-service',
        'tip.portal.components.aa.restrictions-manage.api', 'tip.portal.components.aa.event-emitter.eventEmitter',
        function ($q, apiService, restrictionsManager, eventEmitter) {

            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/common/common-components/manage-roles/manage-roles.html',
                scope: {
                    assignRolesModules: '=',
                    rmRoles: '=',
                    getManageRestrictionMessage: '=?',
                    hasNonDeloitteUsers: '=?'
                },
                link: function (scope, element, attrs) {
                    scope.assignRole = function (item) {
                        var authStatements = [];
                        item.roles && item.roles.length && item.roles.forEach(function (item) {
                            item.authStatement && authStatements.push(item.authStatement);
                        });

                        var message = scope.getManageRestrictionMessage && scope.getManageRestrictionMessage();
                        var isNonDeloitteusersPresent = scope.hasNonDeloitteUsers && scope.hasNonDeloitteUsers();

                        var modal = restrictionsManager(scope.rmRoles).add(
                            item.module,
                            {authStatements: authStatements},
                            message,
                            isNonDeloitteusersPresent
                        );

                        modal.result.then(function (user) {
                            if (!user) {
                                return;
                            }

                            assignRole(item.module.id, user.authStatements);

                            eventEmitter.emit('manage-role:change');
                        });
                    };

                    scope.editRole = function ($event, module, dataRole) {
                        $event.stopPropagation();
                        $event.preventDefault();

                        var modal = restrictionsManager(scope.rmRoles).edit(module, {authStatements: [dataRole.authStatement]}, dataRole.role.id);

                        modal.result.then(function (user) {
                            if (!user) {
                                return;
                            }

                            assignRole(module.id, user.authStatements);

                            eventEmitter.emit('manage-role:change');
                        });
                    };

                    scope.removeRole = function ($event, moduleData, roleId) {
                        $event.stopPropagation();
                        $event.preventDefault();

                        moduleData.roles = moduleData.roles.filter(function (item) {
                            return item.role.id !== roleId;
                        });

                        eventEmitter.emit('manage-role:change');
                    };

                    function assignRole(moduleId, authStatements) {
                        var moduleData = scope.assignRolesModules.filter(function (item) {
                            return item.module.id === moduleId;
                        })[0];
                        var roleIds, role;

                        if (moduleData.roles && moduleData.roles.length) {
                            roleIds = moduleData.roles.map(function (item) {
                                return item.role.id;
                            });

                            authStatements.forEach(function (item) {
                                if (roleIds.indexOf(item.tipRole.id) !== -1) {
                                    role = moduleData.roles.filter(function (data) {
                                        return data.role.id === item.tipRole.id;
                                    })[0];

                                    role.authStatement = item;
                                } else {
                                    moduleData.roles.push({
                                        role: item.tipRole,
                                        authStatement: item
                                    });
                                }
                            });
                        } else {
                            moduleData.roles = [];
                            authStatements.forEach(function (item) {
                                moduleData.roles.push({
                                    role: item.tipRole,
                                    authStatement: item
                                });
                            });
                        }
                    }
                }
            };
        }]);
})();
