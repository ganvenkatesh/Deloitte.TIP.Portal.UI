(function () {
    'use strict';

    angular
        .module('tip.portal')
        .config(routeConfig);

    // .run(routeRun);

    /** @ngInject */
    function routeConfig($stateProvider, $locationProvider, CONFIG) {

        $stateProvider
            .state('tip', {
                url: '',
                abstract: true,
                views: {
                    '': {
                        template: '<div ui-view></div>',
                        controller: 'tip.portal.layout.controller'
                    },
                    'top': {
                        template: '<portal-nav-top base-image-url="baseImageUrl" show-wrench-icon="true" links="profileLinks"></portal-nav-top><portal-nav-top-sec></portal-nav-top-sec><tip-portal-context-bar></tip-portal-context-bar>',
                        controller: 'tip.portal.header.controller'
                    },
                    'left': {
                        template: '<portal-left-menu></portal-left-menu>',
                        controller: 'tip.portal.left.controller'
                    },
                    'footer': {
                        template: CONFIG.CUSTOM_FOOTER_ELEMENT ? CONFIG.CUSTOM_FOOTER_ELEMENT : '<portal-footer></portal-footer>'
                    }
                }
            })
            .state('tip.no-modules', {
                url: '/no-modules',
                templateUrl: 'tip.portal/tmpl/no-modules.tmpl.html'
            })
            .state('tip.loading', {
                url: '/loading',
                templateUrl: 'tip.portal/tmpl/loading.tmpl.html'
            })
            .state('tip.choose-module', {
                url: '/choose-module',
                templateUrl: 'tip.portal/tmpl/choose-module.tmpl.html'
            })
            .state('tip.home', {
                url: '/',
                templateUrl: 'tip.portal/tmpl/home.tmpl.html',
                controller: 'HomeCtrl'
            });
        $locationProvider.html5Mode(true);
    }

})();
