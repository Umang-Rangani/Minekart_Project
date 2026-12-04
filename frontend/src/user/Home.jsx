import { useEffect } from "react";
import BrandList from "./BrandList";
import CategoryList from "./CategoryList";
import ProductList from "./ProductList";
import ProductOfferList from "./ProductOfferList";
import RecommendedProducts from "./RecommendedProducts";
import { useUser } from "../context/userProvider";

export default function Home() {
  const { user } = useUser();

  useEffect(() => {
    document.title = " MineKart";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-screen w-full ">
      {/* Category Navigation */}
      <section className="w-full">
        <CategoryList />
      </section>

      {/* Home Content */}
      <main className="w-full pt-18 sm:pt-15 lg:pt-18 pb-15">
        {/* Top Brands */}
        <section className="w-full border-b border-mk-primary-soft">
          <div className="py-4 sm:py-9 lg:py-10">
            <BrandList />
          </div>
        </section>

        {/* Best Offers */}
        <section className="w-full border-b border-mk-primary-soft">
          <div className="py-6 sm:py-9 lg:py-10">
            <ProductOfferList />
          </div>
        </section>

        {/* Recommended For You */}
        {user && (
          <section className="w-full border-b border-mk-primary-soft">
            <div className="py-6 sm:py-9 lg:py-10">
              <RecommendedProducts />
            </div>
          </section>
        )}

        {/* All Products */}
        <section className="w-full border-b border-mk-primary-soft">
          <div className="py-6 sm:py-9 lg:py-10">
            <ProductList />
          </div>
        </section>
      </main>
    </div>
  );
}
