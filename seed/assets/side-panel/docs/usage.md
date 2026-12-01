```tsx
{editing ? (
  <SidePanel title="Edit project" onClose={() => setEditing(null)} footer={<SaveButtons />}>
    <ProjectForm />
  </SidePanel>
) : null}
```
