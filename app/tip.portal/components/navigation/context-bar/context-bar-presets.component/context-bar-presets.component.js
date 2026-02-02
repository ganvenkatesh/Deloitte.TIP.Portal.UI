(function () {
    'use strict';

    angular.module('tip.portal.components.navigation.context-bar').directive('tipPortalContextBarPresets', function () {
        return {
            restrict: 'E',
            scope: {},
            template: '<div class="ns-popover-tooltip context-bar-tooltip">\n    <div class="popover-content" >\n        <div class="data-content">\n            <div class="row">\n                <div class="col-sm-8">\n                    <input type="text" id="tip-preset-name" tip-key-bind="{ ENTER: \'saveNewPreset()\' }" value="" class="form-control"\n                           placeholder="Preset name" ng-model="presetName" required validation-message="Enter {0}"/>\n                </div>\n                <div class="col-sm-4">\n                    <button class="btn btn-primary" ng-click="saveNewPreset()"\n                            ng-disabled="validateNewPresetName()">\n                        Save\n                    </button>\n                </div>\n            </div>\n        </div>\n    </div>\n    <div class="popover-content">\n        <div class="data-content">\n            <div class="save-preset">\n                <form name="myFormEx">\n                    <ul class="presets">\n                        <li class="preset row context-bar-header"><h3>My Presets</h3></li>\n                        <li class="preset row default" ng-repeat="preset in userPresets | orderBy: [\'-updatetedAt\'] | limitTo:50">\n                            <div class="col-sm-1">\n                                <label>\n                                    <input name="tip-preset"\n                                           type="radio"\n                                           ng-change="changePreset()"\n                                           ng-model="$parent.selectedPreset"\n                                           ng-value="preset" style="display: none !important;"/>\n                                    <span></span>&nbsp;&nbsp;\n                                </label>\n                            </div>\n                            <div class="col-sm-7 tip-preset-name">\n                                <div class="tip-preset-name-container" ng-if="preset.name.length <= 20">{{preset.name | limitTo: 20}}</div>\n                                <div ng-if="preset.name.length > 20" uib-tooltip="{{preset.name}}" tooltip-placement="top" class="context-bar-long-preset-name">\n                                    {{preset.name | limitTo: 20}}{{preset.name.length > 20 ? \' ...\' : \'\'}}\n                                </div>\n                            </div>\n                            <div class="col-sm-3 icons">\n                                <button\n                                        aria-label="Close" ng-click="deletePreset(preset)" uib-tooltip="Delete Preset"\n                                        tooltip-append-to-body="true" tooltip-class="ns-popover-tooltip-theme"\n                                        type="button" class="close">\n                                    <span class="glyphish-close"></span>\n                                </button>\n                            </div>\n                        </li>\n                        <li class="preset row" ng-if="userPresets.length === 0">No Saved Presets.</li>\n                    </ul>\n                </form>\n            </div>\n        </div>\n    </div>\n <div class="popover-content" style="border-top: 1px solid #d8dbdf;"><div class="data-content">Total User Presets: {{userPresets.length}} | Maximum: {{CUSTOM_PRESET_COUNT}}</div> </div>',
            controller: ContextBarPresetsController
        };
    });

    function ContextBarPresetsController($scope, tipMessageBus, tipPortalContextBar, tipPortalContextBarPresets, portalNavigation, tipNotification, CONFIG, $timeout, tipContext, $rootScope) {

        $scope.userPresets = [];
        var currentModule;

        $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
            if (newValue === true) {

                if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                    tipPortalContextBarPresets.loadUserPresets(portalNavigation.getCurrentModule().id);
                } else if (tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name)).length > 0) {
                    tipPortalContextBarPresets.loadUserPresets(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                }
            }
        });
        $scope.CUSTOM_PRESET_COUNT = tipPortalContextBar.getPresetMaxCount();


        /* Subscribing for module select event */
        tipMessageBus.subscribe({
            module: 'tipui',
            channel: 'tipui',
            topic: 'navigation.module.select',
            callback: function (envelope, data) {

                if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                    tipPortalContextBarPresets.loadUserPresets(portalNavigation.getCurrentModule().id);
                } else if (tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name) !== null && tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name)).length > 0) {
                    tipPortalContextBarPresets.loadUserPresets(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                }

            }
        });

        tipMessageBus.subscribe({
            module: 'tipui',
            channel: 'tipui',
            topic: 'navigation.initialized',
            callback: function (envelope, data) {
                $rootScope.$watch('navigationInitialized', function (newValue, oldValue, scope) {
                    if (newValue === true) {

                        if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                            tipPortalContextBarPresets.loadUserPresets(portalNavigation.getCurrentModule().id);
                        } else if (tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name) !== null && tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name)).length > 0) {
                            tipPortalContextBarPresets.loadUserPresets(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                        }
                    }
                });

            }
        });

        /* Subscribing to presets.loaded event */
        tipMessageBus.subscribe({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.presets.loaded',
            callback: function (envelope, data) {
                $scope.userPresets = data.presets;
            }
        });
        /* Subscribing to presets.reset event */
        tipMessageBus.subscribe({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.reset',
            callback: function (envelope, data) {
                $scope.selectedPreset = null;
            }
        });
        /* Subscribing to presets.reset event */
        tipMessageBus.subscribe({
            module: 'tipui',
            channel: 'tipui',
            topic: 'context-bar.presets.added',
            callback: function (envelope, data) {
                $scope.selectedPreset = data.preset;
                $scope.changePreset();
            }
        });

        /* Function for preset name validation for button */
        $scope.validateNewPresetName = function () {
            var result = angular.isUndefined($scope.presetName) || $scope.presetName.length < tipPortalContextBar.getPresetNameMinLength()
                || $scope.presetName.length > tipPortalContextBar.getPresetNameMaxLength();
            return result;
        };

        /* Function for adding preset */
        $scope.saveNewPreset = function () {
            if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                tipPortalContextBarPresets.addUserPreset(portalNavigation.getCurrentModule().id, $scope.presetName);
                $scope.userPresets = tipPortalContextBarPresets.getUserPresets(portalNavigation.getCurrentModule().id);
            } else {
                tipPortalContextBarPresets.addUserPreset(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name), $scope.presetName);
                $scope.userPresets = tipPortalContextBarPresets.getUserPresets(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
            }

            $scope.presetName = '';
        };

        /* Function for deleting preset */
        $scope.deletePreset = function (preset) {
            if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                tipPortalContextBarPresets.deleteUserPreset(portalNavigation.getCurrentModule().id, preset);
                $scope.userPresets = tipPortalContextBarPresets.getUserPresets(portalNavigation.getCurrentModule().id);
            } else {
                tipPortalContextBarPresets.deleteUserPreset(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name), preset);
                $scope.userPresets = tipPortalContextBarPresets.getUserPresets(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
            }

        };

        /* Function for changing the preset */
        $scope.changePreset = function () {
            var selectors = JSON.parse($scope.selectedPreset.jsonData);
            var selectorsReferences = [];
            var selectorsConfigs = [];

            if (tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id).length > 0) {
                selectorsReferences = tipPortalContextBar.getSelectorsReferences(portalNavigation.getCurrentModule().id);
                selectorsConfigs = tipPortalContextBar.getSelectorsConfigs(portalNavigation.getCurrentModule().id);
            } else {
                selectorsReferences = tipPortalContextBar.getSelectorsReferences(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
                selectorsConfigs = tipPortalContextBar.getSelectorsConfigs(tipPortalContextBar.getSelectorsGroupIdByState(portalNavigation.getCurrentState().name));
            }

            angular.forEach(selectorsConfigs, function (selector) {
                if (selectors[selector.id] && selectors[selector.id].text) {
                    if (angular.isDefined(selectorsReferences[selector.id].text)) selectorsReferences[selector.id].text(selectors[selector.id].text);
                    if (angular.isDefined(selectorsReferences[selector.id].value)) {

                        if (selectorsReferences[selector.id].options.type === 'multi-select') {

                            selectorsReferences[selector.id].dataSource._filter = undefined;
                            selectorsReferences[selector.id].dataSource.fetch().then(function () {
                                var selectdItems = _.zipWith(selectors[selector.id].text, selectors[selector.id].value, function (text, value) {
                                    var o = {};
                                    o[selectorsReferences[selector.id].options.dataTextField] = text;
                                    o[selectorsReferences[selector.id].options.dataValueField] = value;
                                    return o;
                                })
                                console.log(selectdItems)

                                selectdItems.forEach(function (t) {
                                    var item = selectorsReferences[selector.id].dataSource.get(t[selectorsReferences[selector.id].options.dataValueField]);
                                    if (!item) {
                                        selectorsReferences[selector.id].dataSource.insert(t);
                                    }
                                });

                                selectorsReferences[selector.id].value(selectors[selector.id].value)
                            })

                        }

                    }
                    //selectorsReferences[selector.id].trigger("change");
                    selectorsReferences[selector.id].enable(true);
                    tipContext.set(portalNavigation.getCurrentModule().title, selector.id, selectors[selector.id]);

                    if (selectorsReferences[selector.id].options.type === 'combo-box') {
                        if (selectorsReferences[selector.id].options.parent) {
                            if (selectors[selector.id].value !== '' && selectors[selector.id].value !== undefined) {
                                selectorsReferences[selector.id].dataSource.filter({
                                    field: selectorsReferences[selector.id].options.parent.field,
                                    operator: "eq",
                                    value: selectors[selectorsReferences[selector.id].options.parent.id].value
                                });
                            } else {
                                selectorsReferences[selector.id].value("");
                                selectorsReferences[selector.id].text("");
                            }

                        } else if (selectors[selector.id].value !== '' && selectors[selector.id].value !== undefined) {
                            selectorsReferences[selector.id].dataSource.filter({
                                field: selectorsReferences[selector.id].options.dataTextField,
                                operator: "startswith",
                                value: selectors[selector.id].text
                            });
                        }
                    }
                }
                else {
                    if (angular.isDefined(selectorsReferences[selector.id].text)) selectorsReferences[selector.id].text('');
                    if (angular.isDefined(selectorsReferences[selector.id].value)) selectorsReferences[selector.id].value('');
                    selectorsReferences[selector.id].dataSource.filter({});
                    tipContext.set(portalNavigation.getCurrentModule().title, selector.id, {});
                    if (selector.parent && !selectors[selector.parent.id].text) {
                        selectorsReferences[selector.id].enable(false);
                    } else {
                        selectorsReferences[selector.id].enable(true);
                    }
                }

            });

            tipMessageBus.publish({
                module: 'tipui',
                channel: 'tipui',
                topic: 'context-bar.presets.changed',
                data: {selectors: selectors}
            });
        }

    }

    ContextBarPresetsController.$inject = ['$scope', 'tipMessageBus', 'tipPortalContextBar', 'tipPortalContextBarPresets', 'portalNavigation', 'tipNotification', 'CONFIG', '$timeout', 'tipContext', '$rootScope'];
})();
