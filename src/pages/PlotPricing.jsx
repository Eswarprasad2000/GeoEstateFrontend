import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiSave,
  FiDollarSign,
} from 'react-icons/fi';
import {
  useGetLayoutQuery,
  useUpdatePlotPricingMutation,
} from '../store/layoutApiSlice';
import './PlotConfig.css';

const PlotPricing = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: layout, isLoading } = useGetLayoutQuery(id);
  const [updatePlotPricing] = useUpdatePlotPricingMutation();

  const [basePrices, setBasePrices] = useState({});
  const [premiums, setPremiums] = useState({});
  const [discounts, setDiscounts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [saveMsg, setSaveMsg] = useState('');

  const plots = layout?.plots || [];

  // Formula: finalPrice = base + (base * premium%) - ((base + base*premium%) * discount%)
  const calculated = useMemo(() => {
    return plots.map((plot) => {
      const base = Number(basePrices[plot._id] ?? plot.basePrice ?? 0);
      const prem = Number(premiums[plot._id] ?? plot.premiumPercentage ?? 0);
      const disc = Number(discounts[plot._id] ?? plot.discountPercentage ?? 0);
      const premiumAmt = (base * prem) / 100;
      const afterPremium = base + premiumAmt;
      const discountAmt = (afterPremium * disc) / 100;
      const finalPrice = afterPremium - discountAmt;
      return { ...plot, basePrice: base, premiumPercentage: prem, discountPercentage: disc, finalPrice };
    });
  }, [plots, basePrices, premiums, discounts]);

  const handleSavePlot = async (plot) => {
    const base = Number(basePrices[plot._id] ?? plot.basePrice ?? 0);
    const prem = Number(premiums[plot._id] ?? plot.premiumPercentage ?? 0);
    const disc = Number(discounts[plot._id] ?? plot.discountPercentage ?? 0);

    setSavingId(plot._id);
    try {
      await updatePlotPricing({
        layoutId: id,
        plotId: plot._id,
        basePrice: base,
        premiumPercentage: prem,
        discountPercentage: disc,
      }).unwrap();
      setSaveMsg(`Plot ${plot.plotNumber} pricing saved!`);
      setTimeout(() => setSaveMsg(''), 2000);
    } catch (err) {
      console.error('Failed to save pricing:', err);
    }
    setSavingId(null);
  };

  const handleSaveAll = async () => {
    setSavingId('all');
    try {
      for (const plot of plots) {
        const base = Number(basePrices[plot._id] ?? plot.basePrice ?? 0);
        const prem = Number(premiums[plot._id] ?? plot.premiumPercentage ?? 0);
        const disc = Number(discounts[plot._id] ?? plot.discountPercentage ?? 0);
        await updatePlotPricing({
          layoutId: id,
          plotId: plot._id,
          basePrice: base,
          premiumPercentage: prem,
          discountPercentage: disc,
        }).unwrap();
      }
      setSaveMsg('All pricing saved!');
      setTimeout(() => setSaveMsg(''), 2000);
    } catch (err) {
      console.error('Failed to save all pricing:', err);
    }
    setSavingId(null);
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>Loading pricing...</p>
      </div>
    );
  }

  return (
    <div className="plot-pricing-page">
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="icon-btn" onClick={() => navigate(`/layouts/${id}`)}>
            <FiArrowLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">Plot Pricing</h1>
            <p className="page-subtitle">{layout?.name} — Set base price and adjustments per plot</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {saveMsg && <span className="save-message">{saveMsg}</span>}
          <button
            className="btn-primary"
            onClick={handleSaveAll}
            disabled={savingId === 'all'}
          >
            <FiSave size={16} />
            {savingId === 'all' ? 'Saving All...' : 'Save All Pricing'}
          </button>
        </div>
      </div>

      <div className="pricing-header-row">
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Formula: Final = Base + (Base &times; Premium%) - ((Base + Premium) &times; Discount%)
        </p>
      </div>

      {plots.length === 0 ? (
        <div className="empty-state">
          <FiDollarSign size={48} />
          <h3>No plots to price</h3>
          <p>Add plots from the Layout Designer first</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Plot #</th>
                <th>Area (sq ft)</th>
                <th>Type</th>
                <th>Facing</th>
                <th>Base Price ($)</th>
                <th>Premium %</th>
                <th>Discount %</th>
                <th>Final Price</th>
                <th>Status</th>
                <th>Save</th>
              </tr>
            </thead>
            <tbody>
              {calculated.map((plot) => (
                <tr key={plot._id}>
                  <td className="td-bold">{plot.plotNumber || '—'}</td>
                  <td>{plot.area || '—'}</td>
                  <td>{plot.plotType || '—'}</td>
                  <td>{plot.facing || '—'}</td>
                  <td>
                    <input
                      className="table-input"
                      type="number"
                      value={basePrices[plot._id] ?? plot.basePrice ?? ''}
                      onChange={(e) =>
                        setBasePrices({ ...basePrices, [plot._id]: e.target.value })
                      }
                      placeholder="0"
                      min="0"
                      style={{ width: 100 }}
                    />
                  </td>
                  <td>
                    <input
                      className="table-input small"
                      type="number"
                      value={premiums[plot._id] ?? plot.premiumPercentage ?? ''}
                      onChange={(e) =>
                        setPremiums({ ...premiums, [plot._id]: e.target.value })
                      }
                      placeholder="0"
                      min="0"
                    />
                  </td>
                  <td>
                    <input
                      className="table-input small"
                      type="number"
                      value={discounts[plot._id] ?? plot.discountPercentage ?? ''}
                      onChange={(e) =>
                        setDiscounts({ ...discounts, [plot._id]: e.target.value })
                      }
                      placeholder="0"
                      min="0"
                    />
                  </td>
                  <td className="price-calculated">
                    ${Math.round(plot.finalPrice).toLocaleString()}
                  </td>
                  <td>
                    <span className={`status-pill ${plot.status}`}>{plot.status}</span>
                  </td>
                  <td>
                    <button
                      className="icon-btn"
                      onClick={() => handleSavePlot(plot)}
                      disabled={savingId === plot._id}
                      title="Save this plot's pricing"
                    >
                      <FiSave size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PlotPricing;
