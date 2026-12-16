import os
import tempfile
import unittest

from app import create_app


class MandiLinkApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.db_path = os.path.join(self.temp_dir.name, "test.db")
        self.app = create_app({"TESTING": True, "DATABASE": self.db_path})
        self.client = self.app.test_client()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_home_offers_separate_retailer_and_supplier_portals(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"I'm a Retailer", response.data)
        self.assertIn(b"I'm a Supplier", response.data)

    def test_retailer_portal_contains_buyer_workflows_only(self):
        response = self.client.get("/retailer")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Compare prices", response.data)
        self.assertIn(b"order-form", response.data)
        self.assertNotIn(b"price-form", response.data)

    def test_supplier_portal_contains_seller_workflows_only(self):
        response = self.client.get("/supplier")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Manage prices", response.data)
        self.assertIn(b"price-form", response.data)
        self.assertNotIn(b"order-form", response.data)

    def test_health_endpoint_returns_version(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["status"], "healthy")
        self.assertIn("version", response.json)
        self.assertTrue(response.json["version"].startswith("v"))

    def test_seeded_products_and_supplier_prices_are_available(self):
        products = self.client.get("/api/products")
        prices = self.client.get("/api/prices")
        self.assertEqual(products.status_code, 200)
        self.assertGreaterEqual(len(products.json), 5)
        self.assertEqual(prices.status_code, 200)
        self.assertGreaterEqual(len(prices.json), 10)

    def test_retailer_can_place_order(self):
        products = self.client.get("/api/products").json
        suppliers = self.client.get("/api/suppliers").json
        product_id = next(p["id"] for p in products if p["name"] == "Tomato")
        supplier_id = suppliers[0]["id"]
        offers = self.client.get(f"/api/prices?product_id={product_id}").json
        supplier_offer = next(o for o in offers if o["supplier_id"] == supplier_id)
        response = self.client.post(
            "/api/orders",
            json={"retailer_name": "Demo Fruit Shop", "product_id": product_id,
                  "supplier_id": supplier_id, "quantity": 5},
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json["total"], round(supplier_offer["price"] * 5, 2))
        self.assertEqual(len(self.client.get("/api/orders").json), 1)

    def test_supplier_can_update_price(self):
        product = next(p for p in self.client.get("/api/products").json if p["name"] == "Tomato")
        supplier = self.client.get("/api/suppliers").json[0]
        response = self.client.post(
            "/api/prices",
            json={"product_id": product["id"], "supplier_id": supplier["id"],
                  "price": 111, "quality": "A Grade"},
        )
        self.assertEqual(response.status_code, 201)
        offers = self.client.get(f"/api/prices?product_id={product['id']}").json
        updated = next(o for o in offers if o["supplier_id"] == supplier["id"])
        self.assertEqual(updated["price"], 111)

    def test_invalid_order_is_rejected(self):
        response = self.client.post("/api/orders", json={"retailer_name": "", "quantity": -1})
        self.assertEqual(response.status_code, 400)

    def test_metrics_endpoint_is_exposed(self):
        self.client.get("/health")
        response = self.client.get("/metrics")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"mandilink_http_requests_total", response.data)


if __name__ == "__main__":
    unittest.main()
