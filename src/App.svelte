<script>
  import { Router, Route } from "svelte-routing";
  import Home from "./pages/Home.svelte";
  import StudentServices from "./pages/StudentServices.svelte";
  import FourOhFour from "./pages/FourOhFour.svelte";
  import Sponsors from "./pages/sponsors.svelte"
  import Howtojoin from "./pages/howtojoin.svelte";
  import LazyPage from "./components/LazyPage.svelte";
</script>

<Router>
  <Route component={Home} path="/" />
  <Route component={StudentServices} path="/services" />
  <Route component={FourOhFour} path="/*" />
  <Route component={Sponsors} path = "/sponsors"/>
  <Route component={Howtojoin} path="/howtojoin"/>
  <Route path="/initiates">
    <LazyPage load={() => import("./pages/Initiates.svelte")} />
  </Route>
  <Route path="/admin">
    <LazyPage load={() => import("./pages/Admin.svelte")} />
  </Route>
</Router>
