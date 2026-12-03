import type {Field, Nullable} from '../types';

import {Component} from 'react';
import {Button, Text, TextArea} from '@gravity-ui/uikit';

import {Text as TextEnum} from '../../plugin/constants';

import {Column} from './Column';

type Props = {
    value: Nullable<string>;
    bodyType?: string;
    editor?: boolean;
    onFormat?: () => void;
};

type State = {
    error: Nullable<string>;
    value: Nullable<string>;
};

export class BodyJson extends Component<Props, State> implements Field<string, string> {
    constructor(props: Props) {
        super(props);

        this.state = {
            error: null,
            value: props.value,
        };
    }

    render() {
        const {error, value} = this.state;

        if (value === undefined || value === null || this.props.bodyType !== 'application/json') {
            return null;
        }

        const onChange = (newValue: string) => {
            this.setState((prevState) => ({
                ...prevState,
                value: newValue,
            }));
        };

        return (
            <Column gap={10}>
                <Text variant="header-1">{TextEnum.BODY_INPUT_LABEL}</Text>
                <TextArea
                    validationState={error ? 'invalid' : undefined}
                    errorMessage={error || undefined}
                    rows={10}
                    name="body"
                    value={value}
                    onUpdate={onChange}
                />
                {this.props.editor && (
                    <div>
                        <Button type="button" onClick={() => this.formatJson(value)}>
                            Format JSON
                        </Button>
                    </div>
                )}
            </Column>
        );
    }

    validate() {
        const submittedValue = this.state.value;
        const error = this.validationError(submittedValue);
        this.setState(({value}) => ({
            error: value === submittedValue ? error : this.validationError(value),
        }));

        return error;
    }

    value() {
        return this.state.value;
    }

    private validationError(value: Nullable<string>) {
        if (!value) {
            return this.isRequired ? 'Required' : undefined;
        }

        if (this.props.editor && this.props.bodyType === 'application/json') {
            try {
                JSON.parse(value);
            } catch {
                return 'Invalid JSON';
            }
        }

        return undefined;
    }

    private formatJson(value: string) {
        try {
            this.setState(
                {value: JSON.stringify(JSON.parse(value), null, 2), error: null},
                this.props.onFormat,
            );
        } catch {
            this.setState({error: 'Invalid JSON'});
        }
    }

    private get isRequired() {
        return this.props.value !== undefined && this.props.value !== null;
    }
}
