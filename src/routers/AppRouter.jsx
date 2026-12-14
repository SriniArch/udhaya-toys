import { Basket } from '@/components/basket';
import { FloatingWhatsApp, Footer, MaintenanceBanner, Navigation } from '@/components/common';
import { WishlistDrawer } from '@/components/wishlist';
import * as ROUTES from '@/constants/routes';
import { createBrowserHistory } from 'history';
import React from 'react';
import { Route, Router, Switch } from 'react-router-dom';
import * as view from '@/views';

export const history = createBrowserHistory();

const AppRouter = () => (
  <Router history={history}>
    <>
      <Navigation />
      <MaintenanceBanner />
      <Basket />
      <WishlistDrawer />
      <Switch>
        <Route component={view.Home} exact path={ROUTES.HOME} />
        <Route component={view.Shop} exact path={ROUTES.SHOP} />
        <Route component={view.FeaturedProducts} exact path={ROUTES.FEATURED_PRODUCTS} />
        <Route component={view.RecommendedProducts} exact path={ROUTES.RECOMMENDED_PRODUCTS} />
        <Route component={view.Search} path={ROUTES.SEARCH} />
        <Route component={view.ViewProduct} path={ROUTES.VIEW_PRODUCT} />
        <Route component={view.Checkout} exact path={ROUTES.CHECKOUT} />
        <Route component={view.OrderTrack} exact path={ROUTES.ORDER_TRACK} />
        <Route component={view.AboutPage} exact path={ROUTES.ABOUT} />
        <Route component={view.ContactPage} exact path={ROUTES.CONTACT} />
        <Route component={view.ShippingReturnsPage} exact path={ROUTES.SHIPPING_RETURNS} />

        <Route component={view.AdminLogin} exact path={ROUTES.ADMIN_LOGIN} />
        <Route component={view.Dashboard} exact path={ROUTES.ADMIN_DASHBOARD} />
        <Route component={view.AdminOrders} exact path={ROUTES.ADMIN_ORDERS} />
        <Route component={view.AdminProducts} exact path={ROUTES.ADMIN_PRODUCTS} />
        <Route component={view.AdminProductEditor} exact path={ROUTES.ADD_PRODUCT} />
        <Route component={view.AdminProductEditor} exact path={ROUTES.EDIT_PRODUCT} />
        <Route component={view.AdminSettings} exact path={ROUTES.ADMIN_SETTINGS} />

        <Route component={view.PageNotFound} />
      </Switch>
      <Footer />
      <FloatingWhatsApp />
    </>
  </Router>
);

export default AppRouter;
