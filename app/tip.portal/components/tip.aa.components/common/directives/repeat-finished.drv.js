(function () {
    'use strict';

    angular.module('tip.portal.components.aa.directives').directive('tipAaRepeatFinished', RepeatFinishedDirective);

    RepeatFinishedDirective.$inject = [];

    function RepeatFinishedDirective() {
        return {
            restrict: 'EA',
            replace: false,
            scope: {
                callback: '=',
                selector: '@'
            },
            link: function (scope, elem, attr) {
                scope.callback($(scope.selector));
            }
        };
    }
})();
