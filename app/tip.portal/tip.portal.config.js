'use strict';

(function () {

    angular.module('tip.portal.config').config(function (portalConfigProvider, tipuiConfigProvider, CONFIG, tipSecurityProvider) {
        var adminLeftMenu = [
            {
                title: 'User Management',
                elements: [{
                    title: 'Deloitte Users',
                    sref: 'tip.admin.aa.deloitte-user-search'
                }, {
                    title: 'Deloitte User Profile',
                    sref: 'tip.admin.aa.deloitte-user-details',
                    showIfOpened: true
                }, {
                    title: 'Non-Deloitte Users',
                    sref: 'tip.admin.aa.non-deloitte-user-search'
                }, {
                    title: 'Non-Deloitte User Profile',
                    sref: 'tip.admin.aa.non-deloitte-user-details',
                    showIfOpened: true
                }, {
                    title: 'Create New Non-Deloitte User',
                    sref: 'tip.admin.aa.non-deloitte-user-create'
                }]
            }, {
                title: 'Group Management',
                elements: [{
                    title: 'Manage Groups',
                    sref: 'tip.admin.aa.group-search'
                }, {
                    title: 'Manage Group',
                    sref: 'tip.admin.aa.group-manage',
                    showIfOpened: true
                }, {
                    title: 'Create Group',
                    sref: 'tip.admin.aa.group-create',
                    showIfOpened: true
                }
                ]
            }, {
                title: 'Role Management',
                elements: [{
                    title: 'Manage Roles',
                    sref: 'tip.admin.aa.role-search'
                }, {
                    title: 'Manage Role',
                    sref: 'tip.admin.aa.role-manage',
                    showIfOpened: true
                }, {
                    title: 'Create Role',
                    sref: 'tip.admin.aa.role-create',
                    showIfOpened: true
                }]
            }
        ];

        portalConfigProvider.registerModule('c9a71a7e-d8c0-e3bf-9da4-d121fc22d799',
            {
                type: 'MODULE',
                id: 'c9a71a7e-d8c0-e3bf-9da4-d121fc22d799',
                title: 'Portal',
                show: true,
                privacyStatementId: '385da4a1-3cee-4079-bfa3-02d5ba05d751',
                termsOfUseId: '4d77ae7a-bf44-40bd-aa67-dd151cd0a32c',
                isDefault: true,
                config: {},
                menu: {
                    HOME: {
                        type: 'TOP_MENU',
                        title: 'Home',
                        sref: 'tip.home'
                        //leftMenu: []
                    },
                    ACCOUNT: {
                        type: 'TOP_MENU',
                        title: 'Support',
                        sref: 'tip.support',
                        leftMenu: [{
                            title: 'Support',
                            elements: [{
                                title: 'Contact Us',
                                sref: 'tip.support.contact-us'
                            }]
                        }
                        ]
                    },
                    ADMIN: {
                        type: 'TOP_MENU',
                        title: 'Admin',
                        sref: 'tip.admin',
                        leftMenuVisible: false,
                        renderType: 'dropdown',
                        leftMenu: adminLeftMenu
                    }
                },
                quickLinks: [
                    {
                        title: 'Company & Market Intelligence',
                        sref: 'http://aersmi.deloitte.com/',
                        iconClass: 'glyphish-binoculars',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'CP3',
                        sref: 'https://cp3tax.deloitte.com/',
                        iconClass: 'glyphish-target',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Dbriefs',
                        sref: 'http://www2.deloitte.com/global/en/pages/about-deloitte/articles/dbriefs-webcasts.html',
                        iconClass: 'glyphish-microphone',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Deloitte International Tax Source',
                        sref: 'https://dits.deloitte.com/',
                        iconClass: 'glyphish-door',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Deloitte People Network Search',
                        sref: 'https://people.deloitteresources.com',
                        iconClass: 'glyphish-binoculars-filled',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'GoSystem Tax RS',
                        sref: 'https://samlsso.deloitte.com/ThomsonSSOLanding/LandingPage.aspx?vendor=GoSystem',
                        iconClass: 'glyphish-globe',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Multistate Tax Alerts',
                        sref: 'http://www2.deloitte.com/us/en/pages/tax/articles/multistate-tax-alert-archive.html',
                        iconClass: 'glyphish-megaphone',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Research Resources',
                        sref: 'https://www.taxshare.com/taxshare/vwAlias/Research?OpenDocument&menuL=TaxShare%3ATaxShareMenu%7CResearch',
                        iconClass: 'glyphish-book-32',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Tax Consulting Framework',
                        sref: 'https://taxconsultingframework.deloitte.com/',
                        iconClass: 'glyphish-grid-3',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Tax Controversy Manager',
                        sref: 'https://tcm.deloitte.com',
                        iconClass: 'glyphish-telescope',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Tax News & Views',
                        sref: 'http://www2.deloitte.com/us/en/pages/tax/articles/tax-news-and-views-newsletter.html',
                        iconClass: 'glyphish-building',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Tax Practice Manual',
                        sref: 'https://www.taxshare.com/taxshare/vwAlias/TPMChapter1?Opendocument&menuL=TaxShare%3ATPMLeftMenu',
                        iconClass: 'glyphish-checkbox',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Tax@Hand',
                        sref: 'http://taxathand.com/',
                        iconClass: 'glyphish-newspaper',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'TaxShare',
                        sref: 'https://www.taxshare.com/TaxShare/vwAlias/TaxShare?OpenDocument&menuL=TaxShare%3ATaxShareMenu%7CTaxShare',
                        iconClass: 'glyphish-gears',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'US Compliance & Reporting Services',
                        sref: 'http://www.taxshare.com/taxshare/(GPTrackLinks)?OpenAgent&Description=Email%20Link%3A%20DN%20Function%20Links%3A%20Compliance%3A%20Process%20Standardization&URL=/tax/serviceline/leadtaxsrvcs.nsf/GPLivePages/Compliance?OpenDocument&WT.mc_id=nav-uscomprprts',
                        iconClass: 'glyphish-gear-filled',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'World Tax Advisor',
                        sref: 'http://www2.deloitte.com/global/en/pages/tax/articles/world-tax-advisor.html',
                        iconClass: 'glyphish-suitcase',
                        type: 'EXTERNAL'
                    },
                    {
                        title: 'Contact Us',
                        sref: 'tip.support.contact-us',
                        iconClass: 'glyphish-envelope',
                        type: 'STATE'
                    },
                    {
                        title: 'Admin',
                        sref: 'tip.admin',
                        iconClass: 'glyphish-wrench',
                        type: 'STATE'
                    }
                ],
                profileLinks: [
                    {
                        title: 'Contact Us',
                        sref: 'tip.support.contact-us',
                        iconClass: 'glyphish-envelope'
                    }
                ],
                contactSupportMail: 'USDeloitteTaxSupport@deloitte.com'
            }
        );

        portalConfigProvider.setCurrentModuleID('98e052a4-b764-4229-8d5c-d0e9f08e4fb3');
        //tipuiConfigProvider.setShowTipPackagesVersion(true);
        tipuiConfigProvider.setTipCorePresetsEndpoint(CONFIG.SET_OF_URLS.TIPCORE_ENDPOINT_PRESETS + "/api/tip/v1/presets");
        tipuiConfigProvider.setCurrentModule({
            id: '98e052a4-b764-4229-8d5c-d0e9f08e4fb3',
            title: 'Platform Admin'
        });

        portalConfigProvider.setAdminWrenchConfig(tipSecurityProvider.PERMISSION_SET.ADMIN_SCREENS);

        CONFIG.ccTop = 300;


    });


}());
