import { Routes } from '@angular/router';
import { Dashboard } from './dashboard/dashboard';
import { Styles } from './styles/styles';
import { Clients } from './clients/clients';
import { Orders } from './orders/orders';
import { Settings } from './settings/settings';
import { NewStyle } from './new-style/new-style';
import { ViewOrder } from './view-order/view-order';
import { Measurements } from './measurements/measurements';
import { Brands } from './brands/brands';
import { ViewBrand } from './view-brand/view-brand';
import { ViewStyle } from './view-style/view-style';
import { ViewClient } from './view-client/view-client';
import { EditProfile } from './edit-profile/edit-profile';
import { Premium } from './premium/premium';
import { Brand } from './brand/brand';
import { Chats } from './chats/chats';
import { Explore } from './explore/explore';
import { inject } from '@angular/core';
import { TokenService } from '../services/token.service';
import { AccountTypes } from '@pindder/contracts';
import { accountGuard } from '../core/account-guard';

export const pagesRoutes: Routes = [
    {   path: '',
        redirectTo: async () => {
            const role = await inject(TokenService).getPreferenceValue('accountType');

            return role === AccountTypes.TAILOR ? '/app/dashboard' : '/app/explore';
        },
        pathMatch: 'full' 
    },
    { path: 'dashboard', component: Dashboard },
    { path: 'explore', canActivate: [accountGuard], component: Explore },
    { path: 'measurements', component: Measurements },
    { path: 'orders', component: Orders },
    { path: 'orders/:id', component: ViewOrder },
    { path: 'clients', component: Clients },
    { path: 'clients/:id', component: ViewClient },
    { path: 'chats', component: Chats },
    { path: 'brands', component: Brands },
    { path: 'brands/:id', component: ViewBrand },
    { path: 'styles', component: Styles },
    { path: 'styles/new', component: NewStyle },
    { path: 'styles/:id', component: ViewStyle },
    { path: 'settings', component: Settings },
    { path: 'settings/brand', component: Brand },
    { path: 'settings/profile-edit', component: EditProfile },
    { path: 'settings/premium', component: Premium },
];