(function(){
	'use strict';

	angular.module('tip.portal.components.aa.event-emitter', [
        // eventemitter
        'rt.eventemitter'
        ])
    	.factory('tip.portal.components.aa.event-emitter.eventEmitter', eventEmitterService);

    function eventEmitterService(eventEmitter) {
        var tipAaEventEmitter = {};
        eventEmitter.inject(tipAaEventEmitter);

        return tipAaEventEmitter;
    }

    eventEmitterService.$inject = ['eventEmitter'];
})();
