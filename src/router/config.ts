const routes = [
  {
    path: ["/", "/home"],
    exact: true,
    component: "Home",
  },
  {
    path: "/graphs",
    exact: true,
    component: "GraphEditor",
  },
];

export default routes;
