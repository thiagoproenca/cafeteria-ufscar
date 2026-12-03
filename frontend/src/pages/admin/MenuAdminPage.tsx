import ProductsList from '../../components/ProductsLists';
import RecipesManager from '../../components/RecipesManager';

/** Reaproveita os gerenciadores existentes de produtos e receitas (estilizados via .legacy). */
export default function MenuAdminPage() {
  return (
    <>
      <div className="page-head"><h1>Cardápio</h1></div>
      <p className="muted" style={{ marginBottom: 16 }}>
        Todo produto precisa de uma receita para poder ser pedido.
      </p>
      <div className="legacy">
        <ProductsList />
        <RecipesManager />
      </div>
    </>
  );
}
