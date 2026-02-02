(function () {
    'use strict';

    angular.module('tip.portal.components.aa.validation', ['tip.portal.components.common-error-handling'])
        .directive('tipAaValidation', ['tip.portal.components.common-error-handling.service', function (errorHandler) {
        return {
            restrict: 'A',
            link: function (scope, elem, attr) {
                var error, tipAaValidation;
                var validators = [
                    {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaRequiredMsg',
                        func: function () {
                            return !!elem.val().length;
                        }
                    }, {
                        isValid: true,
                        name: 'tipAaMaxMsg',
                        func: function () {
                            return elem.val().length <= attr.tipAaMaxVal;
                        }
                    }, {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaMinMsg',
                        func: function () {
                            return elem.val().length >= attr.tipAaMinVal;
                        }
                    }, {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaRangeMsg',
                        func: function () {
                            return !elem.val().length || elem.val().length >= attr.tipAaMinVal && elem.val().length <= attr.tipAaMaxVal;
                        }
                    }, {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaValueRangeMsg',
                        func: function () {
                            var value = parseInt(elem.val());
                            var min = parseInt(attr.tipAaMinVal);
                            var max = parseInt(attr.tipAaMaxVal);

                            return !isNaN(value) && value >= min && value <= max;
                        }
                    }, {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaPatternMsg',
                        func: function () {
                            return !elem.val() || new RegExp(attr.tipAaPatternVal, 'i').test(elem.val());
                        }
                    }, {
                        isValid: true,
                        onBlur: true,
                        name: 'tipAaEmailMsg',
                        func: function () {
                            return !elem.val() || new RegExp(/^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/i).test(elem.val());
                        }
                    }
                ].filter(function (item) {
                    return attr[item.name];
                });

                var vals = attr.tipAaValidation.split('.');
                var obj = scope;

                vals.forEach(function (item) {
                    !obj[item] && (obj[item] = {});
                    obj = obj[item];
                });

                tipAaValidation = obj;

                !tipAaValidation.items && (tipAaValidation.items = []);
                !tipAaValidation._validators && (tipAaValidation._validators = []);
                !tipAaValidation.validate && (tipAaValidation.validate = function (resetState) {
                    var length = tipAaValidation._validators.filter(function (item) {
                        return item(resetState);
                    }).length;
                    return length === tipAaValidation._validators.length;
                });

                var helpBlock = elem.parent().find('.error-message').get(0);
                if (!helpBlock) {
                    helpBlock = angular.element(errorHandler.sanitizeHTML('<span class="error-message"></span>'));
                    elem.after(helpBlock);
                }

                scope.$watch(attr.ngModel, function (newVal, oldVal) {
                    if (newVal || oldVal && newVal !== oldVal) {
                        validate(false, function (item) {
                            return !item.onBlur;
                        });
                    }
                });

                elem.bind('blur', function () {
                    validate(false, function (item) {
                        return item.onBlur;
                    });
                });

                function validate(resetState, filter) {
                    var hasErrorBlock;
                    error = '';

                    if (tipAaValidation.disabled) {
                        resetState = true;
                    }

                    if (!resetState) {
                        validators.filter(function (item) {
                            return !item.isValid || !filter || filter(item);
                        }).some(function (item) {
                            var result = item.func();

                            if (!result) {
                                error = item.name;
                                item.isValid = false;
                            } else {
                                item.isValid = true;
                            }
                            return !result;
                        });
                    }

                    hasErrorBlock = elem.closest('[has-error-block]');

                    if (error) {
                        helpBlock.innerHTML = attr[error];
                        !hasErrorBlock.hasClass('has-error') && hasErrorBlock.addClass('has-error');

                        return false;
                    } else {
                        if (resetState || validators.filter(function (item) {
                            return !item.isValid;
                        }).length === 0) {
                            helpBlock.innerHTML = '';
                            hasErrorBlock.hasClass('has-error') && hasErrorBlock.removeClass('has-error');
                        }

                        return true;
                    }
                }

                tipAaValidation._validators.push(validate);

                tipAaValidation.reset = function () {
                    tipAaValidation.validate(true);
                };
            }
        };
    }]);
})();
