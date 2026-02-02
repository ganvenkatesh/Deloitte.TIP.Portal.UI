(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage')
        .directive('tipAaNonDeloitteUserCreate', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-manage/non-deloitte-user-create/non-deloitte-user-create.html',
                scope: {
                    configuration: '=?'
                },
                controller: 'tip.portal.components.aa.user-manage.non-deloitte-user-create-ctrl'
            };
        });
})();
