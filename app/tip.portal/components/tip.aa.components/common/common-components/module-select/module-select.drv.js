(function () {
    'use strict';

    angular.module('tip.portal.components.aa.common-components')
        .directive('tipAaModuleSelect', [
            'portalConfig',
            'User',
            'tip.portal.components.common-error-handling.service',
            'tip.aa.oidc.authService',
            function (portalConfig, UserProfile, errorHandler, authService) {
                return {
                    restrict: 'E',
                    replace: true,
                    templateUrl: 'tip.portal/components/tip.aa.components/common/common-components/module-select/module-select.html',
                    scope: {
                        placeholder: '=?',
                        optionLabel: '=?', //Define the text of the default empty item.
                        primitive: '=?',
                        options: '=',
                        modules: '=?',
                        model: '='
                    },
                    link: function (scope, element, attrs) {
                        var _ADMIN = '98e052a4-b764-4229-8d5c-d0e9f08e4fb3';
                        var CURRENT_MODULE = authService.moduleId || portalConfig.getCurrentModuleID();

                        var modules = [];
                        var filter = function (list, GUID) {
                            return list;
                        };
                        if (CURRENT_MODULE !== _ADMIN) {
                            filter = function (list, GUID) {
                                return [_.find(list, function (item) {
                                    return item.id === GUID;
                                })];
                            };
                        }

                        // A&A
                        if (UserProfile.profile) {
                            modules = filter(UserProfile.profile.modules, CURRENT_MODULE);
                            scope.modules = modules;
                        } else {
                            modules = {
                                transport: {
                                    read: function (options) {
                                        UserProfile.getProfile().then(function (result) {
                                            var m = filter(result.modules, CURRENT_MODULE);
                                            options.success(m);
                                            scope.modules = m;
                                        }).catch(function (e) {
                                            var sanitizedRespond = errorHandler.sanitizeJSON(e);
                                            options.error(sanitizedRespond);
                                        });
                                    }
                                }
                            };
                        }
                        var isPrimitive = _.isUndefined(scope.primitive) ? true : scope.primitive;
                        scope.modulesOptions = {
                            placeholder: scope.placeholder || 'Select Module ...',
                            optionLabel: scope.optionLabel,
                            dataTextField: 'name',
                            dataValueField: 'id',
                            valuePrimitive: isPrimitive,
                            dataBound: function () {
                                if (!scope.optionLabel && !scope.model) {
                                    var tmp = this.dataSource.data()[0];
                                    scope.model = isPrimitive ? tmp.id : tmp;
                                }

                                if (_.isFunction(scope.options.dataBound)) {
                                    scope.options.dataBound.call(this);
                                }

                            },
                            change: scope.options.change,
                            dataSource: modules
                        };
                    }
                };
            }]);
})();
