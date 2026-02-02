'use strict';

angular.module('tip.portal.security')
    .directive('tipHasPermissions',['tipSecurity', function (tipSecurity) {

        function link(scope, element, attrs) {

            scope.$watch(attrs.tipHasPermissions, function (permissions) {

                if (tipSecurity.checkPermissions(permissions)) {
                    element.show();
                } else {
                    element.hide();
                }
            })
        }

        return {
            link: link
        }
}]);


