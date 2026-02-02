'use strict';

angular.module('tip.portal.components.contact-us',[])
    .config(function ($stateProvider){
        $stateProvider.state('tip.support', {
            url: '/support',
            template: '<ui-view></ui-view>'
        }).state('tip.support.contact-us', {
            url: '/contact-us',
            params: {
                message: null
            },
            template: '<contact-us></contact-us>'
        });
    });
