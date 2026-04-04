Component({
  properties: {
    schema: {
      type: String,
      value: ''
    }
  },

  data: {
    fields: [],
    formData: {}
  },

  observers: {
    'schema': function(schema) {
      if (schema) {
        try {
          const parsed = JSON.parse(schema);
          this.setData({ fields: parsed.fields || [] });
        } catch (e) {
          console.error('解析表单配置失败', e);
          this.setData({ fields: [] });
        }
      }
    }
  },

  methods: {
    onInputChange(e) {
      const field = e.currentTarget.dataset.field;
      const value = e.detail.value;
      this.setData({ [`formData.${field}`]: value });
      this.triggerEvent('change', { field, value });
    },

    onSwitchChange(e) {
      const field = e.currentTarget.dataset.field;
      const checked = e.detail.value;
      this.setData({ [`formData.${field}`]: checked });
      this.triggerEvent('change', { field, value: checked });
    },

    onPickerChange(e) {
      const field = e.currentTarget.dataset.field;
      const index = e.detail.value;
      const options = this.data.fields.find(f => f.key === field)?.options || [];
      const value = options[index];
      this.setData({ [`formData.${field}`]: value });
      this.triggerEvent('change', { field, value });
    },

    onDateChange(e) {
      const field = e.currentTarget.dataset.field;
      const value = e.detail.value;
      this.setData({ [`formData.${field}`]: value });
      this.triggerEvent('change', { field, value });
    },

    getFormData() {
      return this.data.formData;
    },

    validateForm() {
      const errors = [];
      this.data.fields.forEach(field => {
        const value = this.data.formData[field.key];
        if (field.required && (!value || (typeof value === 'string' && !value.trim()))) {
          errors.push(`${field.label}不能为空`);
        }
      });
      return errors;
    }
  }
});
