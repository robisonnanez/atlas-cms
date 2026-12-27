import AtlasForgeEditor from './components/AtlasForgeEditor.jsx';

// Expone el componente para las vistas que acceden al editor desde el navegador.
window.AtlasForgeEditor = AtlasForgeEditor;

// Registra el editor con el identificador que utiliza Atlas para seleccionarlo.
window.AtlasEditorRegistry = window.AtlasEditorRegistry || {};
window.AtlasEditorRegistry['atlas-forge-editor'] = {
  name: 'Atlas Forge Editor',
  component: AtlasForgeEditor,
};

export default AtlasForgeEditor;
