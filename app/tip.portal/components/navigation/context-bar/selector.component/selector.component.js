'use strict';

angular.module('tip.portal.components.navigation.context-bar').directive('tipPortalSelector', function ($compile, $timeout) {

    return {
        restrict: 'E',
        scope: {
            options: "<"
        },
        link: function (scope, element) {
            var template = '';
            var tipComboBox = '<tip-combo-box-selector options="options"></tip-combo-box-selector>';
            var tipMultiSelect = '<tip-multi-select-selector options="options"></tip-multi-select-selector>';

            switch (scope.options.type) {
                case 'combo-box':
                    template = tipComboBox;
                    break;
                case 'multi-select':
                    template = tipMultiSelect;
                    break;
                default:
                    template = tipComboBox;
            }
            $timeout(function () {
                element.append(template);
                $compile(element.contents())(scope)
            }, true);
        }
    }
});
