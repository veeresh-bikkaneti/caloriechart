// ponytail: minimal json-server wrapper, one route override so the response
// shape matches Open Food Facts (`{ product }`) instead of json-server's default.
const jsonServer = require('json-server');
const server = jsonServer.create();
const router = jsonServer.router('db.json');

server.use(jsonServer.defaults());

server.get('/api/v2/product/:code.json', (req, res) => {
    const product = router.db.get('product').find({ code: req.params.code }).value();
    if (!product) return res.status(404).json({ status: 0 });
    res.json({ code: product.code, status: 1, product });
});

server.use(router);
server.listen(3001, () => console.log('Mock Open Food Facts API on :3001'));
