import MechanicalSelector from '../animations/MechanicalSelector'

export default function MapModeSelector({ mode, onChange }) {
  return (
    <MechanicalSelector
      label="Map Representation"
      value={mode}
      onChange={onChange}
      options={[
        { value: 'campus', label: 'Campus' },
        { value: 'blueprint', label: 'Blueprint' },
        { value: 'graph', label: 'Graph' },
      ]}
    />
  )
}
