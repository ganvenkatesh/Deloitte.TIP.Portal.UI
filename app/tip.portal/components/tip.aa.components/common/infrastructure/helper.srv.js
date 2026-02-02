(function () {
    'use strict';

    angular.module('tip.portal.components.aa.helper', [])
        .service('tip.portal.components.aa.helper.main', helperMainService);

    function helperMainService($templateCache) {
        return {
            getContent: function (url) {
                var tpl = $templateCache.get(url);

                if (tpl) {
                    return {template: tpl.replace(/\\/g, '\\\\')};
                } else {
                    return {url: url};
                }
            }
        };
    }

    helperMainService.$inject = ['$templateCache'];
})();
