/**
 * @class tipContext
 * @description Service for handling global context
 * @member tip.portal.components
 * @namespace tip.portal.components.context-manager
 */

angular.module('tip.portal.components.context-manager').service('tipContext',['tipMessageBus','portalNavigation', '$rootScope', function (tipMessageBus, portalNavigation, $rootScope) {

	/* Service instance */
	var service = {};

	/* Global context variable which stores all modules data stores */
	var globalContext = {};

	$rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
	    if (newValue === true) {
				globalContext[portalNavigation.getCurrentModule().title.toLowerCase()] = {};
		}
	});

	/**
	 * @function get
	 * @description returns context object by module name and context key
	 * @member tipContext
	 * @param {String} _noduleName_ - Module name
	 * @param {String} _key_ - Module context object key
	 * @returns {ContextObject} - Context Object
	 */

	service.get = function (_moduleName_, _key_) {
		_moduleName_ = _moduleName_.toLowerCase();
		return (angular.isDefined(globalContext[_moduleName_]) && angular.isDefined(globalContext[_moduleName_][_key_])) ? globalContext[_moduleName_][_key_] : {};
	};

	/**
	 * @function set
	 * @description add's context object to global context by module name and context key
	 * @member tipContext
	 * @param {String} _noduleName_ - Module name
	 * @param {String} _key_ - Module context object key
	 * @param {String} _object_ - Object which will be added to global context
	 */

	service.set = function (_moduleName_, _key_, _object_) {
		_moduleName_ = _moduleName_.toLowerCase();
		if (angular.isDefined(_moduleName_) && angular.isDefined(_key_) && angular.isDefined(globalContext[_moduleName_])) {
			globalContext[_moduleName_][_key_] = _object_;
			tipMessageBus.publish({
				module: _moduleName_,
				channel: _moduleName_,
				topic: 'context.'+_key_+'.changed',
				data: {key: _key_, object: _object_}
			});
		}
	};

	/**
	 * @function getGlobalContext
	 * @description returns global context object
	 * @member tipContext
	 * @returns {GlobalContextObject} - Global Context Object
	 */

	service.getGlobalContext = function () {

		return globalContext;
	};

	/*service.registerLoader = function (loader) {
		loaders.push(loader);
	};

	service.load = function () {

		angular.forEach(loaders, function (loader, index, loaders) {
			loaders[index] = loader();
		});
		return loaders;
	};*/

	return service;

}]);
