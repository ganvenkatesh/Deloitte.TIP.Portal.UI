'use strict';

/**
 * @class tipPortalContextBarPresets
 * @description Service for handling created context bar presets
 * @member tipui.core
 * @namespace tipui.core.context-bar
 */
angular.module('tip.portal.components.navigation.context-bar')
    .service('tipPortalContextBarPresets', function (tipPortalContextBar, CONFIG, tipNotification, $http, tipContext, portalNavigation, tipMessageBus, tipHelperFactory) {

        var service = {};
        var userPresets = {};
        var selectedPreset = {};

        /**
         * @function getSelectedPreset
         * @description returns selected preset for given module GUID and current user
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @returns {preset} - Preset object
         */

        service.getSelectedPreset = function (_guid_) {

            if (angular.isUndefined(selectedPreset[_guid_])) {
                selectedPreset[_guid_] = {};
            }
            return selectedPreset[_guid_];
        };

        /**
         * @function setSelectedPreset
         * @description sets selected preset for given module GUID and current user
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {preset} _preset_ - Preet object
         */

        service.setSelectedPreset = function (_guid_, _preset_) {

            if (angular.isUndefined(selectedPreset[_guid_])) {
                selectedPreset[_guid_] = {};
            }
            selectedPreset[_guid_] = _preset_;
        };

        /**
         * @function checkPresetsQuantity
         * @description checks if there are less presets than or equal max
         * @param [presets] presetsArr - Presets objects array
         */

        function checkPresetsQuantity(presetsArr) {
            return (presetsArr.length <= tipPortalContextBar.getPresetMaxCount());
        }

        /**
         * @function addUserPresets
         * @description add's user presets to presets collection by module GUID and current user
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param [presets] _presets_ - Presets objects array
         */

        service.addUserPresets = function (_guid_, _presets_) {
            if (!checkPresetsQuantity(_presets_)) {
                tipNotification.showToasterMessage('Maximum number of presets (15) has been reached.', 'warning');
            }
            if (angular.isUndefined(userPresets[_guid_])) {
                userPresets[_guid_] = {};
            }
            userPresets[_guid_] = _presets_;
        };
        /**
         * @function addUserPreset
         * @description add's user preset to presets collection by module GUID
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {String} _presetName_ - Preset name
         */

        service.addUserPreset = function (_guid_, _presetName_) {
            var currentModule = portalNavigation.getCurrentModule();
            var errorOccured = false;
            if (angular.isUndefined(_presetName_) || _presetName_.length < tipPortalContextBar.getPresetNameMinLength()) {
                tipNotification.showToasterMessage('Preset name is too short', 'danger');
                errorOccured = true;
            } else if (_presetName_.length > tipPortalContextBar.getPresetNameMaxLength()) {
                tipNotification.showToasterMessage('Preset name is too long', 'danger');
                errorOccured = true;
            }
            if (angular.isUndefined(userPresets[_guid_])) {
                userPresets[_guid_] = [];
            }

            if (userPresets[_guid_].length >= tipPortalContextBar.getPresetMaxCount()) {
                tipNotification.showToasterMessage('Maximum number of presets (15) has been reached. Please delete a preset to continue.', 'warning');
                errorOccured = true;
            }

            var presetData = {};

            var isNotSet = true;
            angular.forEach(tipPortalContextBar.getSelectorsConfigs(_guid_), function (selector, index, array) {
                var obj = tipContext.get(currentModule.title, selector.id);
                console.log(tipContext.getGlobalContext());
                isNotSet = isNotSet && Object.keys(obj).length === 0;
                presetData[selector.id] = obj;
            });

            if (isNotSet) {
                tipNotification.showToasterMessage('No values selected for saving preset. Please select some values', 'warning');
                errorOccured = true;
            }

            if (errorOccured) {
                return;
            }

            var now = new Date();
            var presetName = this.validatePresetName(_guid_, _presetName_);
            var preset = {
                'id': tipHelperFactory.createGuid(),
                'widgetid': _guid_,
                'name': presetName,
                'jsonData': JSON.stringify(presetData),
                'isDefault': false,
                'updatetedAt': now.toISOString()
            };
            userPresets[_guid_].push(preset);
            $http({
                method: 'POST',
                data: preset,
                async: true,
                url: CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_PRESETS + '/api/tip/v1/presets',
                headers: {'Content-Type': 'application/json; charset=UTF-8'},
                'withCredentials': true
            }).then(function (data) {
                tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'context-bar.presets.added',
                    data: {preset: preset}
                });
                service.setSelectedPreset(_guid_, preset);
                tipNotification.showToasterMessage('Preset is created', 'success');
            }, function (error) {
                service.deleteUserPreset(_guid_, preset);
                if (angular.isDefined(error.errors) && angular.isDefined(error.errors.general)) {
                    tipNotification.showToasterMessage(error.errors.general, 'danger');
                } else {
                    tipNotification.showToasterMessage('Save preset error', 'danger');
                }
            });
        };
        /**
         * @function deleteUserPreset
         * @description delete user preset from presets collection by module GUID and preset id
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {preset} _preset_ - Preset object
         */

        service.deleteUserPreset = function (_guid_, _preset_) {
            if (angular.isUndefined(userPresets[_guid_])) {
                userPresets[_guid_] = {};
            }
            userPresets[_guid_].forEach(function (element, index, array) {
                if (element.id === _preset_.id) {
                    array.splice(index, 1);
                    $http({
                        method: 'POST',
                        async: true,
                        url: CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_PRESETS + '/api/tip/v1/presets' + '/' + _preset_.id + '/delete',
                        headers: {'Content-Type': 'application/json; charset=UTF-8'},
                        'withCredentials': true
                    }).then(function (success) {
                        tipNotification.showToasterMessage('Preset is deleted', 'success');
                    }, function (error) {
                        if (!error || 0 === error.length) {
                            error = 'Error. Preset not deleted';
                        }
                        userPresets.push(_preset_);
                        tipNotification.showToasterMessage(error, 'danger');
                    });
                }
            });
        };
        /**
         * @function loadUserPresets
         * @description load user presets from presets endpoint by module GUID and current user
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @returns {preset} - Preset object
         */

        service.loadUserPresets = function (_guid_) {

            $http({
                method: 'GET',
                async: true,
                url: CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_PRESETS + '/api/tip/v1/presets' + '/widget/' + _guid_,
                headers: {'Content-Type': 'application/json; charset=UTF-8'},
                'withCredentials': true
            }).then(function (result) {
                service.addUserPresets(_guid_, result.data.presets);
                while (!checkPresetsQuantity(result.data.presets)) {
                    service.deleteUserPreset(_guid_, result.data.presets.pop());
                }
                tipMessageBus.publish({
                    module: 'tipui',
                    channel: 'tipui',
                    topic: 'context-bar.presets.loaded',
                    data: {presets: result.data.presets}
                });
                //tipNotification.showToasterMessage('Preset is loaded', 'success');
            });
        };
        /**
         * @function getUserPresets
         * @description gets user presets from presets collection by module GUID
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @returns [presets] - Presets array
         */

        service.getUserPresets = function (_guid_) {

            return userPresets[_guid_];
        };

        /**
         * @function validatePresetName
         * @description gets user presets from presets collection by module GUID and preset name
         * @member tipPortalContextBarPresets
         * @param {String} _guid_ - GUID of unique defined selectors set
         * @param {String} nameToValidate - name to validate
         * @returns [presets] - unique name for preset
         */
        service.validatePresetName = function (_guid_, nameToValidate) {
            if (angular.isUndefined(userPresets[_guid_])) {
                return nameToValidate;
            }

            var biggestNum = 0;
            var origName = nameToValidate;
            var nameExists = false;


            angular.forEach(userPresets[_guid_], function (preset) {
                /*
                 * Get part of the new name before last occurrence of '('
                 */
                var part = '';
                if (preset.name.indexOf('(') === -1 && preset.name.indexOf(')') === -1) {
                    part = preset.name;
                } else {
                    part = preset.name.substring(0, preset.name.toLowerCase().lastIndexOf('(') - 1);
                }
                if (part.toLowerCase() === nameToValidate.toLowerCase()) {
                    nameExists = true;
                    var regExp = /\(([^)]+)\)$/g;
                    var foundItRegEx = regExp.exec(preset.name);
                    if (foundItRegEx !== null && foundItRegEx[1]) {
                        if (parseInt(foundItRegEx[1]) > biggestNum) {
                            biggestNum = parseInt(foundItRegEx[1]);
                        }
                    }
                } else if (preset.name.toLowerCase() === nameToValidate.toLowerCase()) {
                    nameExists = true;
                }
            });
            var newName = (origName + ' (' + (biggestNum + 1) + ')');
            return nameExists ? newName : origName;
        };


        return service;

    });
