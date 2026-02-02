'use strict';

angular
	.module('tip.portal.components.navigation.top-menu')
	.service('navTopFilterService', function () {
		var filterIconFlag;
		return {
		    getFilterIconFlag: function () {
		        return filterIconFlag;
		    },
		    setFilterIconFlag: function (flag) {
		        filterIconFlag = flag;
		    }
		};
	});
