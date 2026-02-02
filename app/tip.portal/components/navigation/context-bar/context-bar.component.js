'use strict';

/**
 * @class tipPortalContextBar
 * @description Configurable context-bar component
 * @member tipui.core
 * @namespace tipui.core.context-bar
 *
 * @Selector object template
 * {
 *      id:                 'selectorId',                           {string}
 *      cascadeFrom:        'parent id string',                     {string}
 *      cascadeFromField    'field to be used to filter the parent' {string}
 *      dataSource:         selectorDataSource                      {kendo DataSource}
 *      dataTextField:      'text',                                 {string}
 *      dataValueField:     'value',                                {string}
 *      headerTemplate:     'htmlHeaderTemplate',                   {html string}
 *      valueTemplate::     'htmlValueTemplate',                    {html string}
 *      template:           'htmlTemplate'                          {html string}
 * }
 * @More detailed information about selector configuration in kendo DropDownList documentation
 */

angular.module('tip.portal.components.navigation.context-bar').directive('tipPortalContextBar', function () {

    return {
        restrict: 'E',
        scope: {},
        template: '<div class="context-bar navbar navbar-fixed-top" ng-show="contextBarShow">\n <div class="col-preset">  <a uib-tooltip="Presets"\n       tooltip-placement="top"\n       tooltip-append-to-body="true"\n       class="btn-presets"\n       role="button"\n       ns-popover="true"\n       ns-popover-template="context-bar-presets-popover"\n       ns-popover-trigger="click"\n       ns-popover-placement="bottom|left"\n       ns-popover-theme="ns-popover-tooltip-theme">\n        <i class="glyphish-tag icon-sm"></i>\n    </a>\n </div>\n    <div class="col-selectors"><span class="form-inline" ng-repeat="selector in selectorCollection">\n        <tip-portal-selector options="selector" class="context-selector"></tip-portal-selector>\n </span></div>\n <div class="col-reset"><a class="btn pull-right" ng-click="reset()" role="button" tabindex="0"><i class="glyphish-revert icon-sm"></i></a></div>\n</div>\n<script type="text/ng-template" id="context-bar-presets-popover">\n    <div class="triangle"></div>\n    <tip-portal-context-bar-presets></tip-portal-context-bar-presets>\n</script>',
        controller: ['$scope', 'tipMessageBus', 'tipPortalContextBar','tipContext', 'portalNavigation', '$rootScope', ContextBarController]
    };
});
function ContextBarController($scope, tipMessageBus, tipPortalContextBar ,tipContext, portalNavigation, $rootScope) {

    var currentModule;
    $scope.contextBarShow = false;
    $scope.selectorCollection = [];

    $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
        if (newValue === true) {
            //currentModule = portalNavigation.getCurrentModule();
            if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ) {
                tipPortalContextBar.enable();
                $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id);
            } else if (tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name)).length > 0 ) {
                tipPortalContextBar.enable();
                $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
            } else {
                tipPortalContextBar.disable();
            }
        }
    });

    /* Subscribing for toogling of context bar event */
    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'context-bar.toggle',
        callback: function (envelope, data) {
            $scope.contextBarShow = data;
        }
    });

    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'context-bar.disable',
        callback: function (envelope, data) {
            $scope.contextBarShow = false;
        }
    });

    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'context-bar.enable',
        callback: function (envelope, data) {
            $scope.contextBarShow = true;
        }
    });

    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'navigation.initialized',
        callback: function (envelope, data) {
            $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
                if (newValue === true) {
                    currentModule = portalNavigation.getCurrentModule();
                    if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ) {
                        tipPortalContextBar.enable();
                        $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id);
                    } else if (tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name) !== null && tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name)).length > 0 ) {
                        tipPortalContextBar.enable();
                        $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                    } else {
                        tipPortalContextBar.disable();
                    }
                }
            });


            //$scope.contextBarShow = $scope.contextBarShow && $scope.selectorCollection.length > 0;
        }
    });

    tipMessageBus.subscribe({
        module: 'tipui',
        channel: 'tipui',
        topic: 'navigation.module.select',
        callback: function (envelope, data) {
            $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
                if (newValue === true) {
                    var moduleId = null;
                    if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ) {
                        moduleId = portalNavigation.getCurrentModule().id;
                        $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id);
                    } else {
                        moduleId = tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name);
                        $scope.selectorCollection = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                    }

                    if (!data.module.id || (data.module.id !== moduleId)) {
                        angular.forEach(tipPortalContextBar.getSelectorsConfigs(data.module.id), function (selector) {
                            tipContext.set(data.module.title, selector.id, {});
                        });
                    }
                    $scope.contextBarShow = Boolean($scope.selectorCollection && $scope.selectorCollection.length);
                }
            });
        }
    });

    /* Initial set up of context bar regarding of configured selectors */

    $scope.reset = function () {

        var selectorsConfigs = [];
        var selectorsReferences = [];

        if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0 ) {
            selectorsConfigs = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id);
            selectorsReferences = tipPortalContextBar.getSelectorsReferences(portalNavigation.getCurrentModule().id);
        } else {
            selectorsConfigs = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
            selectorsReferences = tipPortalContextBar.getSelectorsReferences(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
        }

        angular.forEach(selectorsConfigs, function (selector, index, array) {
            if (angular.isDefined(selectorsReferences[selector.id].text)) selectorsReferences[selector.id].text('');
            if (angular.isDefined(selectorsReferences[selector.id].value)) selectorsReferences[selector.id].value('');
            selectorsReferences[selector.id].dataSource.filter({});
            tipContext.set(portalNavigation.getCurrentModule().title, selector.id, {});

            if (selector.parent && selector.type === 'combo-box') {
                selectorsReferences[selector.id].enable(false);
            }

        });

        tipMessageBus.publish({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.reset',
            data: {}
        });
    }

}
//ContextBarController.$inject = ['$scope', 'tipMessageBus', 'tipPortalContextBar','tipContext', 'portalNavigation', '$rootScope'];
