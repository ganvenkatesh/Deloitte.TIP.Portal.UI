(function () {
    'use strict';

    angular
        .module('tip.portal')
        .controller('tip.portal.controller', MainController);

    /** @ngInject */
    function MainController($log) {
        $log.debug('tip.portal.controller');
    }
})();
