import React from 'react';

interface ProjectEditFormProps {
  name: string;
  description: string;
  saving: boolean;
  error: string;
  onNameChange: (v: string) => void;
  onDescChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px',
  border: '2px solid #dfe1e6', borderRadius: '4px',
  boxSizing: 'border-box', fontSize: '14px',
};

const labelStyle: React.CSSProperties = {
  display: 'block', marginBottom: '5px',
  fontSize: '13px', fontWeight: 600, color: '#172b4d',
};

export default function ProjectEditForm({
  name, description, saving, error,
  onNameChange, onDescChange, onSubmit, onCancel,
}: ProjectEditFormProps) {
  return (
    <section style={{
      marginBottom: '20px', padding: '20px', background: 'white',
      borderRadius: '8px', border: '1px solid #dfe1e6',
    }}>
      <h3 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#172b4d' }}>Edit Project</h3>
      {error && <p style={{ color: 'red', fontSize: '13px', marginBottom: '10px' }}>{error}</p>}

      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={labelStyle}>Project Name</label>
          <input
            type="text" required value={name}
            onChange={(e) => onNameChange(e.target.value)}
            style={inputStyle}
          />
        </div>
        <div>
          <label style={labelStyle}>Description</label>
          <textarea
            value={description}
            onChange={(e) => onDescChange(e.target.value)}
            style={{ ...inputStyle, minHeight: '70px', resize: 'vertical' }}
          />
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button type="submit" disabled={saving}
            style={{ padding: '8px 18px', background: '#0052cc', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}>
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button type="button" onClick={onCancel}
            style={{ padding: '8px 18px', background: 'none', border: '1px solid #dfe1e6', borderRadius: '4px', cursor: 'pointer', fontSize: '14px' }}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}