(function () {
    'use strict';

    angular.module('tip.portal.components.aa.user-manage')
        .directive('tipAaDeloitteUserDetails', function () {
            return {
                restrict: 'E',
                templateUrl: 'tip.portal/components/tip.aa.components/user-manage/deloitte-user/deloitte-user-details.html',
                scope: {
                    deloitteUserGuid: '=?'
                },
                controller: 'tip.portal.components.aa.user-manage.deloitte-user-ctrl'
            };
        });
})();
