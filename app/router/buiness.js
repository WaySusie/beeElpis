module.exports = (app, router) => {
  const { buiness: bussinessController } = app.controller;

  router.get('/api/proj/product', bussinessController.get.bind(bussinessController));
  router.put('/api/proj/product', bussinessController.update.bind(bussinessController));
  router.post('/api/proj/product', bussinessController.create.bind(bussinessController));
  router.delete('/api/proj/product', bussinessController.remove.bind(bussinessController));
  router.get('/api/proj/product/list', bussinessController.getList.bind(bussinessController));
  router.get(
    '/api/proj/product_enum/list',
    bussinessController.getProjectEnumList.bind(bussinessController),
  );
};
